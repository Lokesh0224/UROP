import { reportLocation } from '../utils/locationSelection';
import { Place } from '../services/geocoding';
import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  Upload,
  ChevronRight,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Image as ImageIcon,
  Tag,
  Layers,
} from 'lucide-react';
import { Issue, SeverityType, LocationData, DuplicateCheckResponse, DuplicateMatch, ISSUE_CATEGORIES, IssueCategoryName } from '../types';
import { LocationPicker } from './map/LocationPicker';
import { getResponsibleAuthority } from '../utils/authority';
import { issueAPI, uploadAPI } from '../services/api';
import { resolveImageUrl } from '../utils/image';
import { SupportConflictError } from '../services/citizenSupport';
import { closedSupportMessage } from '../utils/upvoteState';
import { canSubmitAnyway, getApiErrorMessage, getBlockMessage, getUpvoteButtonState, meetsMinimumDescriptionLength, MIN_DESCRIPTION_LENGTH, shouldShowDuplicatePanel } from '../utils/duplicateFlow';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { SubmissionReceipt } from './SubmissionReceipt';
import { receiptFromReport, ReportReceipt } from '../utils/confirmedAction';
import { useAuth } from '../context/AuthContext';

const CATEGORY_NAMES = Object.keys(ISSUE_CATEGORIES) as IssueCategoryName[];

interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (issueData: {
    photoUrl?: string;
    category: string;
    label: string;
    description: string;
    severity: SeverityType;
    location: LocationData;
  }) => Promise<Issue>;
  onUpvote: (issueId: string) => Promise<void>;
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onUpvote,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState<ReportReceipt | null>(null);
  const mutationBusy = useRef(false);
  const geocodingAttempt = useRef(0);
  const geocodingAbort = useRef<AbortController | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  // Two-tier category state
  const [selectedCategory, setSelectedCategory] = useState<IssueCategoryName | 'Other' | ''>('');
  const [customCategory, setCustomCategory] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [customLabel, setCustomLabel] = useState('');

  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<SeverityType>('Medium');
  const [location, setLocation] = useState<LocationData>({
    latitude: 0,
    longitude: 0,
    country: 'India',
    state: 'Tamil Nadu',
    district: 'Chennai',
    city: 'Chennai',
    locality: '',
  });

  // Derived helpers
  const effectiveCategory =
    selectedCategory === 'Other' ? customCategory.trim() : (selectedCategory as string);
  const effectiveLabel =
    selectedLabel === 'Other' ? customLabel.trim() : selectedLabel;

  const subLabels: string[] =
    selectedCategory && selectedCategory !== 'Other'
      ? [...ISSUE_CATEGORIES[selectedCategory as IssueCategoryName]]
      : [];

  const [isLoading, setIsLoading] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  useEffect(() => {
    if (!isOpen) setIsGeocoding(false);
    return () => { geocodingAttempt.current++; geocodingAbort.current?.abort(); };
  }, [isOpen]);
  const [error, setError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<'review' | 'checking' | 'saving' | 'duplicates' | 'upvoted'>('review');
  const [duplicateResponse, setDuplicateResponse] = useState<DuplicateCheckResponse | null>(null);
  const [upvotingId, setUpvotingId] = useState<string | null>(null);
  const [localQuotaExhausted, setLocalQuotaExhausted] = useState(false);
  const attemptRef = useRef(0);
  const closeCalledRef = useRef(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const duplicateHeadingRef = useRef<HTMLHeadingElement>(null);
  const closeModal = () => {
    if (closeCalledRef.current) return;
    closeCalledRef.current = true;
    attemptRef.current += 1;
    onClose();
  };
  const invalidateAttempt = () => {
    attemptRef.current += 1;
    mutationBusy.current = false;
    setIsLoading(false);
    setSubmitState('review');
    setDuplicateResponse(null);
    setUpvotingId(null);
  };

  // Camera states
  type CameraStatus = 'idle' | 'starting' | 'ready' | 'capturing' | 'error' | 'denied';
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = (keepStatus = false) => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setIsCameraOpen(false);
    if (!keepStatus) {
      setCameraStatus('idle');
    }
  };

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      closeCalledRef.current = false;
      setStep(1);
      setReceipt(null);
      mutationBusy.current = false;
      setLocationConfirmed(false);
      setPhotoUrl('');
      setPhotoFile(null);
      setCapturedImage(null);
      setSelectedCategory('');
      setCustomCategory('');
      setSelectedLabel('');
      setCustomLabel('');
      setDescription('');
      setSeverity('Medium');
      setLocalQuotaExhausted(false);
      invalidateAttempt();
      setError(null);
      setCameraStatus('idle');
      setIsCameraOpen(false);
      stopCamera(true);
    } else {
      attemptRef.current += 1;
      mutationBusy.current = false;
      setIsLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (submitState === 'duplicates') {
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      duplicateHeadingRef.current?.focus();
    }
  }, [submitState]);

  useEffect(() => {
    if (!stream || !videoRef.current) return;

    const video = videoRef.current;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;

    const playPromise = video.play();
    if (playPromise) {
      playPromise
        .then(() => setCameraStatus('ready'))
        .catch((playError) => {
          console.error('Video play failed:', playError);
          setError('Camera is starting, but autoplay was blocked by the browser. Please try again.');
          setCameraStatus('error');
        });
    }
  }, [stream]);

  useEffect(() => {
    return () => {
        stopCamera(true);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]'
    ) ?? []).filter((element) => element.getClientRects().length > 0);
    controls()[0]?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        stopCamera();
        closeModal();
      }
      if (event.key === 'Tab') {
        const items = controls();
        const first = items[0];
        const last = items[items.length - 1];
        if (!first) { event.preventDefault(); dialogRef.current?.focus(); return; }
        if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const startCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setError('This browser does not support camera access. Please upload a photo instead.');
      return;
    }

    try {
      setError(null);
      setCameraStatus('starting');
      setIsCameraOpen(true);

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setStream(mediaStream);
    } catch (err: any) {
      console.error('Camera error:', err);
      stopCamera(true);
      setCameraStatus(err.name === 'NotAllowedError' ? 'denied' : 'error');

      if (err.name === 'NotAllowedError') {
        setError('Camera access was denied. Please allow camera permission in your browser settings, or upload a photo instead.');
      } else if (err.name === 'NotFoundError') {
        setError('No camera was found on this device. Please upload a photo instead.');
      } else if (err.name === 'NotReadableError') {
        setError('The camera is in use by another app or is unavailable right now. Please try again or upload a photo instead.');
      } else if (err.name === 'OverconstrainedError') {
        setError('This device does not support the requested camera settings. Please try again or upload a photo instead.');
      } else if (err.name === 'SecurityError') {
        setError('Camera access is blocked because this page is not in a secure context. Please use localhost/HTTPS or upload a photo instead.');
      } else {
        setError('Unable to access the camera. Please try uploading a photo instead.');
      }
    }
  };

  const capturePhoto = async () => {
    if (!canvasRef.current || !videoRef.current) {
      setError('Camera not ready. Please wait a moment and try again.');
      return;
    }

    const video = videoRef.current;
    if (video.readyState < 2) {
      setError('Camera not ready. Please wait a moment and try again.');
      return;
    }

    try {
      setCameraStatus('capturing');
      const canvas = canvasRef.current;

      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas context unavailable.');
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.9);
      });

      if (!blob) {
        throw new Error('Unable to create image from the camera frame.');
      }

      const file = new File([blob], `civic-issue-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });

      setPhotoFile(file);
      setCapturedImage(canvas.toDataURL('image/jpeg', 0.9));
      stopCamera();
    } catch (err: any) {
      console.error('Capture photo failed:', err);
      setError(err.message || 'Unable to capture the photo. Please try again.');
      setCameraStatus('ready');
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setPhotoFile(null);
    setPhotoUrl('');
    setError(null);
    setCameraStatus('starting');
    startCamera();
  };

  const usePhoto = async () => {
    if (!photoFile) {
      setError('Please capture or upload a photo before continuing.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const { imageUrl } = await uploadAPI.uploadImage(photoFile);
      setPhotoUrl(imageUrl);
      setCapturedImage(null);
      setPhotoFile(null);
      setStep(2);
    } catch (err: any) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsLoading(true);
        setError(null);
        const { imageUrl } = await uploadAPI.uploadImage(file);
        setPhotoUrl(imageUrl);
        setPhotoFile(file);
      } catch (err: any) {
        setError(err.message || 'Failed to upload photo');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const removePhoto = () => {
    setPhotoUrl('');
    setPhotoFile(null);
    setCapturedImage(null);
  };

  // Reverse geocode manual/GPS selections; autocomplete already includes address details.
  const handleLocationChange = async (lat: number, lng: number, place?: Place) => {
    const attempt = ++geocodingAttempt.current;
    geocodingAbort.current?.abort();
    invalidateAttempt();
    setIsGeocoding(!place);
    setLocationConfirmed(true);
    setLocation(reportLocation(lat, lng, place));
    if (place) return;
    const controller = new AbortController();
    geocodingAbort.current = controller;

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        { signal: controller.signal }
      );
      const data = await response.json();

      if (attempt !== geocodingAttempt.current) return;
      if (data && data.address) {
        const addr = data.address;
        const newLocality =
          addr.suburb ||
          addr.neighbourhood ||
          addr.residential ||
          addr.road ||
          addr.quarter ||
          '';

        const newCity =
          addr.city || addr.town || addr.municipality || addr.village || '';
        const newDistrict =
          addr.state_district || addr.county || addr.district || newCity;
        const newState = addr.state || '';
        const newCountry = addr.country || '';

        invalidateAttempt();
        setLocation({
          latitude: lat,
          longitude: lng,
          country: newCountry,
          state: newState,
          district: newDistrict,
          city: newCity,
          locality: newLocality,
        });
      }
    } catch (err) {
      // Address fields remain editable when reverse geocoding is unavailable.
    } finally {
      if (attempt === geocodingAttempt.current) setIsGeocoding(false);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (!locationConfirmed) {
        setError('Please select a valid location on the map');
        return;
      }
      if (!location.locality.trim()) {
        setError('Please enter locality / area name');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      // Validate category
      if (!selectedCategory) {
        setError('Please select a main category for the issue.');
        return;
      }
      if (selectedCategory === 'Other' && !customCategory.trim()) {
        setError('Please enter a custom category name.');
        return;
      }
      // Validate label
      if (!selectedLabel) {
        setError('Please select a sub-label for the issue.');
        return;
      }
      if (selectedLabel === 'Other' && !customLabel.trim()) {
        setError('Please enter a custom label name.');
        return;
      }
      if (!description.trim()) {
        setError('Please provide a detailed issue description.');
        return;
      }
      if (!meetsMinimumDescriptionLength(description)) {
        setError('Please write at least 25 characters in the description.');
        return;
      }
      setStep(4);
    }
  };

  const handleBack = () => {
    invalidateAttempt();
    setError(null);
    stopCamera();
    setCapturedImage(null);
    if (step > 1) {
      setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleSubmit = async () => {
    if (isLoading || mutationBusy.current || receipt) return;
    mutationBusy.current = true;
    const attemptId = ++attemptRef.current;
    setIsLoading(true);
    setSubmitState('checking');
    setError(null);
    const payload = { photoUrl: photoUrl.trim() || undefined, category: effectiveCategory, label: effectiveLabel, description, severity, location };
    try {
      let result: DuplicateCheckResponse | null = null;
      try {
        result = await issueAPI.checkDuplicates({
        category: effectiveCategory,
        label: effectiveLabel,
        description,
        location: { latitude: Number(location.latitude), longitude: Number(location.longitude) },
      });
      } catch (err) {
        if (import.meta.env.DEV) {
          const checkError = err as { response?: { status?: unknown }; code?: unknown };
          const status = typeof checkError?.response?.status === 'number' ? checkError.response.status : undefined;
          const code = typeof checkError?.code === 'string' ? checkError.code : undefined;
          console.warn('[duplicate-check] failed (continuing to create)', { status, code });
        }
      }
      if (attemptRef.current !== attemptId) return;
      if (result && shouldShowDuplicatePanel(result)) {
        setDuplicateResponse(result);
        setSubmitState('duplicates');
        return;
      }
      setSubmitState('saving');
      const created = await onSubmit(payload);
      if (attemptRef.current === attemptId) setReceipt(receiptFromReport(created));
    } catch (err) {
      if (attemptRef.current === attemptId) setError(getApiErrorMessage(err));
    } finally {
      if (attemptRef.current === attemptId) {
        mutationBusy.current = false;
        setIsLoading(false);
        setSubmitState((state) => state === 'checking' || state === 'saving' ? 'review' : state);
      }
    }
  };

  const submitAnyway = async () => {
    if (isLoading || mutationBusy.current || receipt) return;
    mutationBusy.current = true;
    const attemptId = ++attemptRef.current;
    setIsLoading(true);
    setSubmitState('saving');
    setError(null);
    try {
      const created = await onSubmit({ photoUrl: photoUrl.trim() || undefined, category: effectiveCategory, label: effectiveLabel, description, severity, location });
      if (attemptRef.current === attemptId) setReceipt(receiptFromReport(created));
    } catch (err) {
      if (attemptRef.current === attemptId) setError(getApiErrorMessage(err));
    } finally {
      if (attemptRef.current === attemptId) {
        mutationBusy.current = false;
        setIsLoading(false);
        setSubmitState((state) => state === 'saving' ? 'duplicates' : state);
      }
    }
  };

  const handleDuplicateUpvote = async (match: DuplicateMatch) => {
    const quotaExhausted = localQuotaExhausted || (!!user && user.upvotesLeft <= 0);
    if (getUpvoteButtonState(match, quotaExhausted) !== 'available' || isLoading || mutationBusy.current || !!receipt) return;
    mutationBusy.current = true;
    const attemptId = ++attemptRef.current;
    setIsLoading(true);
    setUpvotingId(match.id);
    setError(null);
    try {
      await onUpvote(match.id);
      if (attemptRef.current !== attemptId) return;
      setSubmitState('upvoted');
      setReceipt({ id: match.id, kind: 'supported' });
    } catch (err) {
      if (attemptRef.current !== attemptId) return;
      const upvoteError = err as { response?: { status?: unknown } };
      if (upvoteError?.response?.status === 400) {
        setDuplicateResponse((current) => current ? {
          ...current,
          matches: current.matches.map((item) => item.id === match.id ? { ...item, hasUpvoted: true } : item),
        } : current);
      } else if (upvoteError?.response?.status === 409) {
        const refreshed = err instanceof SupportConflictError ? err.issue : undefined;
        setDuplicateResponse(current => current ? { ...current, matches: current.matches.map(item => item.id === match.id ? { ...item, supportClosed: true, status: refreshed?.status, hasUpvoted: refreshed?.hasUpvoted ?? false } : item) } : current);
      } else if (upvoteError?.response?.status === 403) {
        setLocalQuotaExhausted(true);
      }
      setError(getApiErrorMessage(err));
    } finally {
      if (attemptRef.current === attemptId) {
        mutationBusy.current = false;
        setIsLoading(false);
        setUpvotingId(null);
      }
    }
  };

  const authority = getResponsibleAuthority(description, location);
  const duplicates = duplicateResponse?.matches || [];
  const quotaExhausted = localQuotaExhausted || (!!user && user.upvotesLeft <= 0);

  return createPortal(
    <div className="motion-scrim fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="report-dialog-title" tabIndex={-1} className="motion-dialog bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-[#E6D8C3] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E6D8C3] flex items-center justify-between bg-[#F5F5F0]">
          <div>
            <h2 id="report-dialog-title" className="text-lg font-bold text-[#2D2D2D]">Report Civic Issue</h2>
            <p className="text-xs text-[#6B6B65]">
              {receipt ? 'Confirmation' : <>Step {step} of 4:{' '}
              {step === 1
                ? 'Add Photo'
                : step === 2
                ? 'Select Location'
                : step === 3
                ? 'Issue Details'
                : 'Review & Submit'}</>}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close report form"
            onClick={() => {
              stopCamera();
              closeModal();
            }}
            className="p-2 hover:bg-white rounded-lg transition-colors text-[#6B6B65]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress */}
        {!receipt && <div className="px-6 py-3 bg-white border-b border-[#E6D8C3] flex justify-between">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className="flex items-center space-x-2 flex-1">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  s === step
                    ? 'bg-[#5D866C] text-white'
                    : s < step
                    ? 'bg-[#E6D8C3] text-[#5D866C]'
                    : 'bg-[#F5F5F0] text-[#9B9B95]'
                }`}
              >
                {s < step ? <CheckCircle2 className="w-4 h-4" /> : s}
              </div>
              {s < 4 && (
                <div
                  className={`h-1 flex-1 rounded-full ${
                    s < step ? 'bg-[#5D866C]' : 'bg-[#F5F5F0]'
                  }`}
                />
              )}
            </div>
          ))}
        </div>}

        {/* Modal Content */}
        <div ref={contentRef} className="flex-1 min-h-0 overflow-y-auto p-6">
        {receipt ? <SubmissionReceipt receipt={receipt} onView={() => { closeModal(); navigate(`/issue/${encodeURIComponent(receipt.id)}`); }} /> :
        <fieldset disabled={isLoading} className="border-0 p-0 m-0 min-w-0 space-y-4 disabled:opacity-100">
          {error && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Photo with Real Camera */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#2D2D2D] mb-1">
                  Photo Evidence
                </label>
                <p className="text-xs text-[#6B6B65] mb-3">
                  Add a photo to help other residents understand the problem. Avoid personal details.
                </p>

                {/* Camera View */}
                {isCameraOpen && !capturedImage && (
                  <div className="space-y-3">
                    <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                        style={{ minHeight: '300px' }}
                      />
                      <canvas ref={canvasRef} className="hidden" />

                      {cameraStatus === 'starting' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <div className="text-center text-white">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                            <p className="text-sm">Starting camera...</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={capturePhoto}
                      disabled={cameraStatus !== 'ready'}
                      className="w-full py-3 bg-[#5D866C] text-white rounded-lg font-semibold hover:bg-[#4E725B] transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Camera className="w-5 h-5" />
                      <span>{cameraStatus === 'ready' ? 'Capture Photo' : 'Starting camera...'}</span>
                    </button>
                    <button
                      onClick={() => stopCamera()}
                      className="w-full py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Captured Image Preview */}
                {capturedImage && (
                  <div className="space-y-3">
                    <div className="rounded-lg overflow-hidden border border-[#E6D8C3] bg-black">
                      <img
                        src={capturedImage}
                        alt="Captured"
                        className="w-full h-auto object-contain"
                        style={{ minHeight: '300px', maxHeight: '400px' }}
                      />
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={retakePhoto}
                        className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors flex items-center justify-center space-x-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Retake</span>
                      </button>
                      <button
                        onClick={usePhoto}
                        disabled={isLoading}
                        className="flex-1 py-2 bg-[#5D866C] text-white rounded-lg font-semibold hover:bg-[#4E725B] transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 motion-spinner" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Use Photo</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Photo Actions - Show when no camera is open */}
                {!isCameraOpen && !capturedImage && !photoUrl && (
                  <div className="space-y-2">
                    <button
                      onClick={startCamera}
                      className="w-full py-3 bg-[#5D866C] text-white rounded-lg font-semibold hover:bg-[#4E725B] transition-colors flex items-center justify-center space-x-2"
                    >
                      <Camera className="w-5 h-5" />
                      <span>📷 Take Photo</span>
                    </button>

                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2 bg-white border border-[#E6D8C3] text-[#2D2D2D] rounded-lg font-medium hover:bg-[#F5F5F0] transition-colors flex items-center justify-center space-x-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>🖼 Upload Photo</span>
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                )}

                {/* Uploaded Photo Preview */}
                {photoUrl && (
                  <div className="space-y-3">
                    <div className="rounded-lg overflow-hidden border border-[#E6D8C3] bg-gray-100">
                      <img
                        src={resolveImageUrl(photoUrl)}
                        alt="Uploaded evidence"
                        className="w-full h-auto object-contain"
                        style={{ minHeight: '200px', maxHeight: '400px' }}
                        onError={() => {
                          console.error('Image load error');
                          setError('Failed to load uploaded image');
                        }}
                      />
                    </div>
                    <button
                      onClick={removePhoto}
                      className="w-full py-2 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}

                {!photoUrl && !isCameraOpen && !capturedImage && (
                  <div className="mt-4 p-4 bg-[#F5F5F0] rounded-lg text-center">
                    <ImageIcon className="w-8 h-8 text-[#9B9B95] mx-auto mb-2" />
                    <p className="text-xs text-[#6B6B65]">
                      A photo can help other residents understand the problem. Avoid including personal information.
                      You can skip this step if needed.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: Location with interactive map */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#2D2D2D] mb-1">
                  Pinpoint Location on Map
                </label>
                <p className="text-xs text-[#6B6B65] mb-2">
                  Choose the exact spot with the map, its center control or coordinates.
                </p>

                <LocationPicker
                  initialPosition={
                    locationConfirmed
                      ? [location.latitude, location.longitude]
                      : undefined
                  }
                  onLocationSelect={handleLocationChange}
                  height="260px"
                />
              </div>

              {isGeocoding && (
                <div className="flex items-center space-x-2 text-xs text-[#5D866C]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Fetching address details...</span>
                </div>
              )}

              {/* 5-Level Hierarchy Form */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label htmlFor="report-location-locality" className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                    Locality / Street *
                  </label>
                  <input id="report-location-locality"
                    type="text"
                    value={location.locality}
                    onChange={(e) => { invalidateAttempt(); setLocation((prev) => ({ ...prev, locality: e.target.value })); }}
                    placeholder="e.g. Anna Nagar 2nd Ave"
                    className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-xs focus:outline-none focus:border-[#5D866C]"
                  />
                </div>

                <div>
                  <label htmlFor="report-location-city" className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                    City / Town *
                  </label>
                  <input id="report-location-city"
                    type="text"
                    value={location.city}
                    onChange={(e) => { invalidateAttempt(); setLocation((prev) => ({ ...prev, city: e.target.value })); }}
                    className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-xs focus:outline-none focus:border-[#5D866C]"
                  />
                </div>

                <div>
                  <label htmlFor="report-location-district" className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                    District *
                  </label>
                  <input id="report-location-district"
                    type="text"
                    value={location.district}
                    onChange={(e) => { invalidateAttempt(); setLocation((prev) => ({ ...prev, district: e.target.value })); }}
                    className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-xs focus:outline-none focus:border-[#5D866C]"
                  />
                </div>

                <div>
                  <label htmlFor="report-location-state" className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                    State *
                  </label>
                  <input id="report-location-state"
                    type="text"
                    value={location.state}
                    onChange={(e) => { invalidateAttempt(); setLocation((prev) => ({ ...prev, state: e.target.value })); }}
                    className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-xs focus:outline-none focus:border-[#5D866C]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Category + Label + Description & Severity */}
          {step === 3 && (
            <div className="space-y-5">

              {/* ── Primary Category Dropdown ─────────────────────────────── */}
              <div>
                <label htmlFor="report-selectedCategory" className="flex items-center gap-1.5 text-sm font-semibold text-[#2D2D2D] mb-1">
                  <Layers className="w-4 h-4 text-[#5D866C]" />
                  Main Category *
                </label>
                <p className="text-xs text-[#6B6B65] mb-2">
                  Select the primary type of civic issue you're reporting.
                </p>
                <select id="report-selectedCategory"
                  value={selectedCategory}
                  onChange={(e) => {
                    invalidateAttempt();
                    const val = e.target.value as IssueCategoryName | 'Other' | '';
                    setSelectedCategory(val);
                    setSelectedLabel('');
                    setCustomLabel('');
                    setCustomCategory('');
                  }}
                  className="w-full h-10 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C] text-[#2D2D2D]"
                >
                  <option value="">— Select a category —</option>
                  {CATEGORY_NAMES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="Other">Other (specify below)</option>
                </select>

                {/* Custom category input */}
                {selectedCategory === 'Other' && (
                  <input
                    type="text"
                    aria-label="Custom category"
                    value={customCategory}
                    onChange={(e) => { invalidateAttempt(); setCustomCategory(e.target.value); }}
                    placeholder="Describe the category…"
                    className="mt-2 w-full h-9 px-3 bg-white border border-[#5D866C]/40 rounded-lg text-sm focus:outline-none focus:border-[#5D866C] placeholder:text-[#9B9B95]"
                  />
                )}
              </div>

              {/* ── Secondary Label Dropdown ──────────────────────────────── */}
              <div>
                <label htmlFor="report-selectedLabel" className="flex items-center gap-1.5 text-sm font-semibold text-[#2D2D2D] mb-1">
                  <Tag className="w-4 h-4 text-[#5D866C]" />
                  Sub-Label *
                </label>
                <p className="text-xs text-[#6B6B65] mb-2">
                  Pick the specific problem type within the selected category.
                </p>
                <select id="report-selectedLabel"
                  value={selectedLabel}
                  disabled={!selectedCategory}
                  onChange={(e) => {
                    invalidateAttempt();
                    setSelectedLabel(e.target.value);
                    setCustomLabel('');
                  }}
                  className="w-full h-10 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C] text-[#2D2D2D] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">— Select a sub-label —</option>
                  {subLabels.map((lbl) => (
                    <option key={lbl} value={lbl}>{lbl}</option>
                  ))}
                  {selectedCategory && (
                    <option value="Other">Other (specify below)</option>
                  )}
                </select>

                {/* Custom label input */}
                {selectedLabel === 'Other' && (
                  <input
                    type="text"
                    aria-label="Specific problem"
                    value={customLabel}
                    onChange={(e) => { invalidateAttempt(); setCustomLabel(e.target.value); }}
                    placeholder="Describe the specific problem…"
                    className="mt-2 w-full h-9 px-3 bg-white border border-[#5D866C]/40 rounded-lg text-sm focus:outline-none focus:border-[#5D866C] placeholder:text-[#9B9B95]"
                  />
                )}
              </div>

              {/* ── Description ──────────────────────────────────────────── */}
              <div>
                <label htmlFor="report-description" className="block text-sm font-semibold text-[#2D2D2D] mb-1">
                  Description *
                </label>
                <p className="text-xs text-[#6B6B65] mb-2">
                  Describe the issue, its severity, and any nearby landmarks.
                </p>
                <textarea id="report-description"
                  rows={4}
                  value={description}
                  onChange={(e) => { invalidateAttempt(); setDescription(e.target.value); }}
                  placeholder="e.g., Large pothole near the bus stop causing traffic congestion and severe danger to two-wheelers during rainy conditions."
                  className="w-full p-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C]"
                />
                <p className="mt-1 text-xs text-[#6B6B65]" aria-live="polite">
                  {description.trim().length} / {MIN_DESCRIPTION_LENGTH} minimum
                  {!meetsMinimumDescriptionLength(description) && <span className="ml-2">Add a little more detail to continue.</span>}
                </p>
              </div>

              {/* ── Severity ─────────────────────────────────────────────── */}
              <div>
                <label className="block text-sm font-semibold text-[#2D2D2D] mb-1">
                  Severity Level *
                </label>
                {/* <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Medium', 'High'] as SeverityType[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={severity === lvl}
                        onClick={() => setSeverity(lvl)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        severity === lvl
                          ? lvl === 'High'
                            ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                            : lvl === 'Medium'
                            ? 'bg-yellow-500 text-white border-yellow-500 shadow-sm'
                            : 'bg-blue-500 text-white border-blue-500 shadow-sm'
                          : 'bg-[#F5F5F0] text-[#6B6B65] border-[#E6D8C3] hover:bg-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div> */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#1A1A1A] uppercase tracking-wider">
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          lvl: 'Low',
                          desc: 'Minor maintenance issues',
                          activeBg: 'bg-blue-500 text-white border-blue-500 shadow-sm',
                        },
                        {
                          lvl: 'Medium',
                          desc: 'Functional inconveniences or disruptions',
                          activeBg: 'bg-yellow-500 text-white border-yellow-500 shadow-sm',
                        },
                        {
                          lvl: 'High',
                          desc: 'Immediate public safety hazards',
                          activeBg: 'bg-orange-500 text-white border-orange-500 shadow-sm',
                        },
                      ] as const
                    ).map(({ lvl, desc, activeBg }) => (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={severity === lvl}
                        onClick={() => setSeverity(lvl)}
                        title={desc}
                        className={`group relative py-3 px-3 rounded-lg text-center font-semibold border transition-all ${
                          severity === lvl
                            ? activeBg
                            : 'bg-[#F5F5F0] text-[#6B6B65] border-[#E6D8C3] hover:bg-white'
                        }`}
                      >
                        <span className="text-xs block">{lvl}</span>

                        {/* Tooltip description on hover */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-48 p-2 bg-gray-900 text-white text-[10px] rounded shadow-lg text-center z-50 pointer-events-none">
                          {desc}
                          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── Suggested department Live Preview ───────────────────── */}
              {description && (
                <div className="p-3 bg-[#5D866C]/10 border border-[#5D866C]/30 rounded-xl space-y-1">
                  <div className="flex items-center space-x-2 text-[#5D866C] font-semibold text-xs">
                    <span>Suggested department · not dispatched</span>
                  </div>
                  <p className="text-xs font-bold text-[#2D2D2D]">{authority.organization}</p>
                  <p className="text-xs text-[#6B6B65]">
                    {authority.department} · No response time is confirmed.
                  </p>
                </div>
              )}

            </div>
          )}

          {submitState === 'saving' && <p className="text-sm text-[#3F654C]" role="status">Saving your report…</p>}
          {submitState === 'checking' && <p className="text-sm text-[#5D866C]" aria-live="polite">Checking for similar reports…</p>}

          {step === 4 && (submitState === 'duplicates' || submitState === 'upvoted') && duplicateResponse && (
            <section className="motion-state space-y-4" aria-labelledby="duplicate-title">
              <div>
                <h3 ref={duplicateHeadingRef} tabIndex={-1} id="duplicate-title" className="text-base font-bold text-[#2D2D2D]">{duplicateResponse.tier === 'high' ? 'This looks like a report that already exists' : 'Similar reports found nearby'}</h3>
                <p className="text-sm text-[#6B6B65] mt-1">{duplicateResponse.tier === 'high' ? 'This matching report is very close to your location and looks like the same problem. Supporting it records that the problem also matters to you.' : 'Please check whether one of these reports describes the same problem.'}</p>
                <p className="mt-2 text-xs font-semibold text-[#5D866C]">{effectiveCategory} · {effectiveLabel}</p>
                {submitState === 'duplicates' && getBlockMessage(duplicateResponse, quotaExhausted) && <p className="mt-2 text-sm text-[#6B6B65]" role="status">{getBlockMessage(duplicateResponse, quotaExhausted)}</p>}
              </div>
              {submitState === 'upvoted' ? (
                <div className="p-4 rounded-xl bg-[#5D866C]/10 border border-[#5D866C]/30">
                  <p className="text-sm font-medium text-[#2D2D2D]">Thanks, your upvote was added to the existing report.</p>
                  <button type="button" onClick={closeModal} className="mt-3 px-4 py-2 bg-[#5D866C] text-white rounded-lg text-sm font-semibold">Done</button>
                </div>
              ) : <div className="space-y-3">
                {duplicates.map((match) => {
                  const state = getUpvoteButtonState(match, quotaExhausted);
                  const buttonText = state === 'own' ? 'You reported this' : state === 'already-upvoted' ? 'You already upvoted this' : state === 'quota-exhausted' ? 'Yearly upvote limit reached' : state === 'closed-to-support' ? 'Closed to support' : 'Upvote this report';
                  return <article key={match.id} className="p-3 rounded-xl border border-[#E6D8C3] bg-white flex gap-3">
                    {match.photoUrl && <img src={resolveImageUrl(match.photoUrl)} alt="Photo of the reported issue" className="w-20 h-20 object-cover rounded-lg" />}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm text-[#2D2D2D]">{match.description}</p>
                      <p className="text-xs text-[#6B6B65]">About {Math.round(match.distanceMeters)} m away · {match.upvotes} upvotes · {new Date(match.createdAt).toLocaleDateString()}</p>
                      <span className="inline-block text-xs font-semibold text-[#5D866C]">{match.tier === 'high' ? 'Very similar' : 'Possibly similar'}</span>
                      <div><button type="button" disabled={state !== 'available' || isLoading} aria-disabled={state !== 'available' || isLoading} aria-describedby={state === 'closed-to-support' ? `duplicate-support-${match.id}` : undefined} onClick={() => handleDuplicateUpvote(match)} className="block px-3 py-1.5 bg-[#5D866C] text-white rounded-lg text-xs font-semibold disabled:opacity-50">{upvotingId === match.id ? 'Adding upvote…' : buttonText}</button>{state === 'closed-to-support' && <p id={`duplicate-support-${match.id}`} className="mt-2 text-xs text-[#4B4B45]">{closedSupportMessage(match.status)}</p>}</div>
                    </div>
                  </article>;
                })}
              </div>}
            </section>
          )}

          {/* STEP 4: Review and Confirmation */}
          {step === 4 && submitState !== 'duplicates' && submitState !== 'upvoted' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#2D2D2D]">Review Your Issue Details</h3>

              <div className="bg-[#F5F5F0] rounded-xl p-4 space-y-3 border border-[#E6D8C3]">
                {photoUrl && (
                  <div className="h-32 rounded-lg overflow-hidden border border-[#E6D8C3]">
                    <img src={resolveImageUrl(photoUrl)} alt="Issue" className="w-full h-full object-cover" />
                  </div>
                )}

                {/* Category & Label badges */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[#6B6B65]">Category:</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#5D866C]/10 text-[#5D866C] rounded-full text-xs font-semibold border border-[#5D866C]/20">
                      <Layers className="w-3 h-3" />
                      {effectiveCategory || '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[#6B6B65]">Label:</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E6D8C3] text-[#6B6B65] rounded-full text-xs font-semibold border border-[#D4C4A8]">
                      <Tag className="w-3 h-3" />
                      {effectiveLabel || '—'}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-[#6B6B65]">Description:</span>
                  <p className="text-sm font-medium text-[#2D2D2D] mt-0.5">{description}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#6B6B65]">Severity:</span>
                    <span
                      className={`ml-2 px-2 py-0.5 rounded font-bold text-white ${
                        severity === 'High'
                          ? 'bg-orange-500'
                          : severity === 'Medium'
                          ? 'bg-yellow-500'
                          : 'bg-blue-500'
                      }`}
                    >
                      {severity}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#6B6B65]">Authority:</span>
                    <span className="ml-2 font-medium text-[#2D2D2D]">{authority.category}</span>
                  </div>
                </div>

                <div className="text-xs">
                  <span className="font-semibold text-[#6B6B65]">Location:</span>
                  <p className="text-[#2D2D2D] mt-0.5">
                    {[location.locality, location.city, location.district, location.state]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p className="text-[#9B9B95] text-[10px] mt-0.5">
                    Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}
                  </p>
                </div>

                <div className="text-xs pt-2 border-t border-[#E6D8C3]">
                  <span className="font-semibold text-[#6B6B65]">Suggested department:</span>
                  <p className="font-bold text-[#5D866C]">{authority.organization}</p>
                  <p className="text-[#6B6B65]">{authority.department}</p>
                </div>
              </div>
            </div>
          )}
        </fieldset>}
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 border-t border-[#E6D8C3] bg-[#F5F5F0] flex items-center justify-between">
          {!receipt && step > 1 && submitState !== 'duplicates' && submitState !== 'upvoted' ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isLoading}
              className="px-4 py-2 bg-white border border-[#E6D8C3] rounded-lg text-sm font-semibold text-[#2D2D2D] hover:bg-[#F5F5F0] transition-colors flex items-center space-x-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {receipt ? <button type="button" className="motion-button min-h-11 px-5 py-2 rounded-xl border border-[#C2A68C] bg-white text-[#2D2D2D] font-semibold" onClick={closeModal}>Done</button> : step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={isLoading || (step === 3 && !meetsMinimumDescriptionLength(description))}
              className="px-5 py-2 bg-[#5D866C] text-white rounded-lg text-sm font-semibold hover:bg-[#4E725B] transition-colors flex items-center space-x-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : submitState === 'upvoted' ? null : submitState === 'duplicates' ? (
            <div className="flex gap-2 ml-auto">
              <button type="button" onClick={() => { invalidateAttempt(); }} disabled={isLoading} className="px-4 py-2 bg-white border border-[#E6D8C3] rounded-lg text-sm font-semibold text-[#2D2D2D] disabled:opacity-50">Edit my report</button>
              {duplicateResponse && canSubmitAnyway(duplicateResponse, quotaExhausted) && <button type="button" onClick={submitAnyway} disabled={isLoading} className="px-4 py-2 bg-[#5D866C] text-white rounded-lg text-sm font-semibold disabled:opacity-50">{duplicateResponse.tier === 'high' ? 'This is a different issue, submit mine' : 'Submit as a new report'}</button>}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isLoading}
              aria-busy={isLoading}
              className="motion-button submission-button px-6 py-2 bg-[#5D866C] text-white rounded-lg text-sm font-semibold hover:bg-[#4E725B] transition-colors flex items-center space-x-2 disabled:opacity-50"
            >
              {isLoading && <Loader2 className="w-4 h-4 motion-spinner" />}
              <span>{isLoading ? (submitState === 'checking' ? 'Checking for similar reports…' : 'Saving report…') : 'Submit Issue'}</span>
            </button>
          )}
        </div>
      </div>
    </div>, document.body
  );
};
