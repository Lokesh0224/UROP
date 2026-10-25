import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Check,
  MapPin,
  Camera,
  Brain,
  Route,
  CheckCircle2,
  ChevronRight,
  Menu,
  X,
  Layers,
  ThumbsUp,
  AlertTriangle,
  Zap,
  Clock,
  Building2,
  Users,
  Search,
  Compass,
  FileCheck2,
  Bell,
  User,
  Flame,
  Filter,
  Eye
} from 'lucide-react';

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedIssueCategory, setSelectedIssueCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<string>('home');

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111827] font-sans selection:bg-[#5D866C]/20 selection:text-[#2C3E35]">
      {/* ─── NAVBAR ─── */}
      <nav className="sticky top-0 z-50 bg-[#FAFAFA]/90 backdrop-blur-xl border-b border-gray-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Logo */}
            <div
              className="flex items-center space-x-3 cursor-pointer group"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <div className="w-10 h-10 rounded-2xl bg-[#5D866C] flex items-center justify-center text-white shadow-md shadow-[#5D866C]/20 group-hover:scale-105 transition-transform">
                <ShieldAlert className="w-5 h-5" strokeWidth={2.4} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-gray-900 tracking-tight">Civic Sense</span>
                  <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#5D866C]/10 text-[#5D866C] border border-[#5D866C]/20">
                    Civic Tech
                  </span>
                </div>
              </div>
            </div>

            {/* Center Navigation Links */}
            <div className="hidden md:flex items-center space-x-1 lg:space-x-2 bg-gray-100/80 p-1.5 rounded-2xl border border-gray-200/70">
              <button
                onClick={() => scrollToSection('how-it-works')}
                className="px-3.5 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded-xl transition-all"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection('explore')}
                className="px-3.5 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded-xl transition-all"
              >
                Explore
              </button>
              <button
                onClick={() => scrollToSection('ai')}
                className="px-3.5 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded-xl transition-all"
              >
                AI
              </button>
              <button
                onClick={() => scrollToSection('about')}
                className="px-3.5 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded-xl transition-all"
              >
                About
              </button>
            </div>

            {/* Right Action Buttons */}
            <div className="hidden md:flex items-center space-x-3">
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-sm font-semibold text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-sm font-semibold text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 shadow-sm rounded-xl transition-all"
              >
                Sign Up
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#5D866C] hover:bg-[#4A6E57] rounded-xl transition-all shadow-md shadow-[#5D866C]/25 flex items-center space-x-1.5 active:scale-95"
              >
                <span>Report an Issue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Menu Toggle Button */}
            <div className="flex md:hidden items-center space-x-2">
              <button
                onClick={() => navigate('/login')}
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#5D866C] rounded-lg"
              >
                Report
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-xl"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white/95 backdrop-blur-xl border-b border-gray-200 px-5 py-4 space-y-3 shadow-lg">
            <div className="space-y-1">
              <button
                onClick={() => scrollToSection('how-it-works')}
                className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection('explore')}
                className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg"
              >
                Explore Map
              </button>
              <button
                onClick={() => scrollToSection('ai')}
                className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg"
              >
                AI Engine
              </button>
              <button
                onClick={() => scrollToSection('about')}
                className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg"
              >
                About
              </button>
            </div>
            <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl text-center"
              >
                Login to Account
              </button>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#5D866C] hover:bg-[#4A6E57] rounded-xl text-center shadow-md"
              >
                Report an Issue
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ─── HERO SECTION ─── */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-16 lg:pb-24">
        {/* Subtle grid background pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e5e7eb80_1px,transparent_1px),linear-gradient(to_bottom,#e5e7eb80_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Typography & CTAs (col-span-6) */}
            <div className="lg:col-span-6 space-y-6 sm:space-y-8">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5D866C]/10 border border-[#5D866C]/20 shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#5D866C]" />
                <span className="text-xs font-bold text-[#2C3E35] tracking-wider uppercase">
                  AI-POWERED CIVIC PLATFORM
                </span>
              </div>

              {/* Headline */}
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-950 tracking-tight leading-[1.08]">
                  Turn Civic Problems
                  <span className="block text-[#5D866C]">Into Action.</span>
                </h1>
                <p className="text-xl sm:text-2xl font-semibold text-gray-800 tracking-tight pt-1">
                  Report. Connect. Resolve.
                </p>
              </div>

              {/* Description */}
              <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl">
                Report public issues with a photo and location. Civic Sense uses AI to understand the problem,
                prevent duplicate complaints and connect it to the right authority.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <button
                  onClick={() => navigate('/login')}
                  className="group px-7 py-4 text-base font-bold text-white bg-[#5D866C] hover:bg-[#4A6E57] rounded-2xl transition-all shadow-lg shadow-[#5D866C]/25 flex items-center justify-center space-x-2 active:scale-98"
                >
                  <span>Report an Issue</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={() => scrollToSection('explore')}
                  className="px-7 py-4 text-base font-semibold text-gray-800 bg-white hover:bg-gray-50 border border-gray-200/90 shadow-sm rounded-2xl transition-all text-center"
                >
                  Explore Issues
                </button>
              </div>

              {/* Small Tagline */}
              <div className="flex items-center space-x-2 pt-2 text-xs sm:text-sm text-gray-500 font-medium">
                <span className="w-2 h-2 rounded-full bg-[#5D866C]" />
                <p>Built for citizens. Connected to communities. Designed for action.</p>
              </div>
            </div>

            {/* Right Column: Hero Visual Mock Civic Map (col-span-6) */}
            <div className="lg:col-span-6 relative">
              <HeroMockMap onMarkerClick={() => navigate('/login')} />
            </div>
          </div>
        </div>
      </section>

      {/* ─── NEXT SECTION: ONE PROBLEM / DUPLICATE DETECTION ─── */}
      <section className="py-20 lg:py-28 bg-white border-y border-gray-200/80 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 border border-amber-500/20 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              <span>Smart Deduplication Engine</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-950 tracking-tight leading-tight">
              One problem.<br />
              One complaint.<br />
              One community.
            </h2>
            <p className="text-lg sm:text-xl font-semibold text-gray-800 pt-1">
              Don't report the same problem twice.
            </p>
            <p className="text-sm sm:text-base text-gray-600 max-w-xl mx-auto">
              Our spatial AI clusters overlapping citizen reports instantly. Instead of 50 fragmented tickets,
              authorities receive one high-priority verified complaint backed by collective upvotes.
            </p>
          </div>

          {/* Duplicate Detection UI Card */}
          <DuplicateDetectionComparison onSupport={() => navigate('/login')} />
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="py-20 lg:py-28 bg-[#FBFBF9] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5D866C]">Process</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-950 tracking-tight">
              How Civic Sense Works
            </h2>
            <p className="text-base text-gray-600">
              A frictionless 4-step pipeline bridging everyday citizens with civic authorities.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01',
                title: 'Report',
                desc: 'Photo + location',
                longDesc: 'Capture an issue in seconds. Automatic GPS geolocation stamps your exact coordinate.',
                icon: Camera,
                color: '#EF4444',
                bgColor: 'bg-red-500/10',
                borderColor: 'border-red-500/20',
              },
              {
                num: '02',
                title: 'Understand',
                desc: 'AI analyzes the issue',
                longDesc: 'Vision models classify category, severity, and detect potential duplicate reports nearby.',
                icon: Brain,
                color: '#F59E0B',
                bgColor: 'bg-amber-500/10',
                borderColor: 'border-amber-500/20',
              },
              {
                num: '03',
                title: 'Route',
                desc: 'Find responsible authority',
                longDesc: 'Smart routing algorithms dispatch the ticket to the exact municipal division responsible.',
                icon: Route,
                color: '#3B82F6',
                bgColor: 'bg-blue-500/10',
                borderColor: 'border-blue-500/20',
              },
              {
                num: '04',
                title: 'Resolve',
                desc: 'Track progress',
                longDesc: 'Receive status milestones in real-time as field teams inspect, work, and fix the problem.',
                icon: CheckCircle2,
                color: '#10B981',
                bgColor: 'bg-emerald-500/10',
                borderColor: 'border-emerald-500/20',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white rounded-3xl p-6 lg:p-7 border border-gray-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className={`w-12 h-12 rounded-2xl ${step.bgColor} border ${step.borderColor} flex items-center justify-center transition-transform group-hover:scale-110`}>
                      <step.icon className="w-6 h-6" style={{ color: step.color }} strokeWidth={2.4} />
                    </div>
                    <span className="text-2xl font-black text-gray-300 tracking-tighter group-hover:text-gray-400 transition-colors">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-950 mb-1">{step.title}</h3>
                  <div className="text-xs font-bold text-[#5D866C] mb-3 uppercase tracking-wider">
                    {step.desc}
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {step.longDesc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── AI SECTION ─── */}
      <section id="ai" className="py-20 lg:py-28 bg-white border-t border-gray-200/80 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#5D866C]/10 text-[#5D866C] border border-[#5D866C]/20 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Intelligence at Scale</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-950 tracking-tight">
              AI that understands your city.
            </h2>
            <p className="text-base sm:text-lg text-gray-600">
              Purpose-built machine intelligence that removes administrative bottlenecks and accelerates public repair timelines.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: 'Duplicate Detection',
                subtitle: 'Spatial Vector Embeddings',
                desc: 'Matches visual patterns and geographic radius to prevent ticket spam and combine community backing.',
                icon: Layers,
                badge: 'Spatial matching',
              },
              {
                title: 'Image Understanding',
                subtitle: 'Multimodal Vision Models',
                desc: 'Automatically evaluates asphalt potholes, garbage spillage volumes, and pipeline burst severity from photos.',
                icon: Camera,
                badge: 'Instant Vision',
              },
              {
                title: 'Category & Severity',
                subtitle: 'Automated Priority Scoring',
                desc: 'Triages High, Medium, and Low risk hazards to ensure immediate public safety dangers are addressed first.',
                icon: AlertTriangle,
                badge: 'Smart Triage',
              },
              {
                title: 'Authority Routing',
                subtitle: 'Municipal Department Mapping',
                desc: 'Directs complaints precisely to zonal corporations, electricity boards, water works, or road departments.',
                icon: Building2,
                badge: 'Zero Bureaucracy',
              },
            ].map((feature, idx) => (
              <div
                key={idx}
                className="bg-[#FAFAFA] rounded-3xl p-7 border border-gray-200 hover:border-[#5D866C]/40 hover:bg-white hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-[#5D866C]/10 border border-[#5D866C]/20 flex items-center justify-center text-[#5D866C]">
                      <feature.icon className="w-6 h-6" strokeWidth={2.2} />
                    </div>
                    <span className="text-[11px] font-bold text-[#5D866C] bg-[#5D866C]/10 px-2.5 py-1 rounded-full border border-[#5D866C]/20">
                      {feature.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-950 mb-1">{feature.title}</h3>
                  <div className="text-xs font-semibold text-gray-500 mb-3">{feature.subtitle}</div>
                  <p className="text-sm text-gray-600 leading-relaxed">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── MAP SECTION ─── */}
      <section id="explore" className="py-20 lg:py-28 bg-[#FBFBF9] border-t border-gray-200/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-700 border border-blue-500/20 text-xs font-bold uppercase tracking-wider">
                <Compass className="w-3.5 h-3.5 text-blue-600" />
                <span>Live Interactive Feed</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-950 tracking-tight">
                See what's happening around you.
              </h2>
              <p className="text-base text-gray-600 max-w-xl">
                Explore real-time verified issues, community upvotes, and municipal action across neighborhood zones.
              </p>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-gray-200 shadow-sm">
              {[
                { key: 'all', label: 'All Issues', icon: Layers },
                { key: 'pothole', label: '🔴 Road Potholes', icon: MapPin },
                { key: 'garbage', label: '🟡 Sanitation', icon: MapPin },
                { key: 'water', label: '🔵 Water Leaks', icon: MapPin },
                { key: 'light', label: '🟢 Streetlights', icon: MapPin },
              ].map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setSelectedIssueCategory(cat.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    selectedIssueCategory === cat.key
                      ? 'bg-gray-900 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Large Map Visual with Complaint Cards */}
          <LargeMapInteractive
            categoryFilter={selectedIssueCategory}
            onOpenReport={() => navigate('/login')}
          />
        </div>
      </section>

      {/* ─── TRACKING SECTION ─── */}
      <section className="py-20 lg:py-28 bg-white border-t border-gray-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5D866C]">Full Lifecycle</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-950 tracking-tight">
              Know what happens after you report.
            </h2>
            <p className="text-base text-gray-600">
              Complete transparency with stage-by-stage status tracking from citizen submission to final resolution.
            </p>
          </div>

          <LifecycleTracker />
        </div>
      </section>

      {/* ─── FINAL CTA ─── */}
      <section className="py-20 lg:py-28 bg-[#F5F5F0] border-t border-gray-200 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#5D866C]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-gray-200 shadow-sm text-xs font-bold text-gray-800">
            <Users className="w-3.5 h-3.5 text-[#5D866C]" />
            <span>Join 15,000+ Active Citizens</span>
          </div>

          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-gray-950 tracking-tight leading-[1.1]">
            See a problem?<br />
            <span className="text-[#5D866C]">Make it count.</span>
          </h2>

          <p className="text-base sm:text-lg text-gray-600 max-w-xl mx-auto leading-relaxed">
            Your smartphone is the most powerful civic tool you own. Report an issue in 30 seconds and let our AI handle the rest.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto px-8 py-4 text-base font-bold text-white bg-[#5D866C] hover:bg-[#4A6E57] rounded-2xl transition-all shadow-xl shadow-[#5D866C]/25 flex items-center justify-center space-x-2 active:scale-98"
            >
              <span>Report an Issue</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-gray-800 bg-white hover:bg-gray-50 border border-gray-200 rounded-2xl transition-all shadow-sm"
            >
              Sign In to Civic Sense
            </button>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer id="about" className="bg-white border-t border-gray-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12 mb-12">
            {/* Column 1: Brand (col-span-2) */}
            <div className="col-span-2 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-[#5D866C] flex items-center justify-center text-white shadow-md">
                  <ShieldAlert className="w-5 h-5" strokeWidth={2.4} />
                </div>
                <span className="text-xl font-bold text-gray-900 tracking-tight">Civic Sense</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed max-w-sm">
                Next-generation civic infrastructure intelligence. Empowering citizens to report, track, and resolve local municipal issues collaboratively.
              </p>
              <div className="text-xs text-gray-500">
                Built for citizens • Connected to communities • Designed for action
              </div>
            </div>

            {/* Column 2: Navigation */}
            <div>
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-4">Platform</h4>
              <ul className="space-y-2.5 text-sm text-gray-600">
                <li>
                  <button onClick={() => scrollToSection('how-it-works')} className="hover:text-gray-900">
                    How It Works
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('explore')} className="hover:text-gray-900">
                    Explore Issues
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('ai')} className="hover:text-gray-900">
                    AI Engine
                  </button>
                </li>
                <li>
                  <button onClick={() => navigate('/login')} className="hover:text-gray-900">
                    Report Issue
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: About & Tech */}
            <div>
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-4">About</h4>
              <ul className="space-y-2.5 text-sm text-gray-600">
                <li>
                  <a href="#about" className="hover:text-gray-900">Our Mission</a>
                </li>
                <li>
                  <a href="#about" className="hover:text-gray-900">Municipal Partners</a>
                </li>
                <li>
                  <a href="#about" className="hover:text-gray-900">Open Data API</a>
                </li>
                <li>
                  <a href="#about" className="hover:text-gray-900">Contact Team</a>
                </li>
              </ul>
            </div>

            {/* Column 4: Legal */}
            <div>
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-4">Legal</h4>
              <ul className="space-y-2.5 text-sm text-gray-600">
                <li>
                  <a href="#about" className="hover:text-gray-900">Privacy Policy</a>
                </li>
                <li>
                  <a href="#about" className="hover:text-gray-900">Terms of Service</a>
                </li>
                <li>
                  <a href="#about" className="hover:text-gray-900">Security</a>
                </li>
                <li>
                  <a href="#about" className="hover:text-gray-900">Citizen Guidelines</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <div>© 2026 Civic Sense Inc. All rights reserved.</div>
            <div className="flex items-center space-x-6">
              <span className="hover:text-gray-800 cursor-pointer">Privacy</span>
              <span className="hover:text-gray-800 cursor-pointer">Terms</span>
              <span className="hover:text-gray-800 cursor-pointer">Contact</span>
            </div>
          </div>
        </div>
      </footer>

      {/* ─── MOBILE BOTTOM BAR ─── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-t border-gray-200 py-2 px-4 flex items-center justify-around shadow-2xl">
        <button
          onClick={() => {
            setActiveTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'home' ? 'text-[#5D866C]' : 'text-gray-500'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-bold">Home</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('map');
            scrollToSection('explore');
          }}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'map' ? 'text-[#5D866C]' : 'text-gray-500'
          }`}
        >
          <MapPin className="w-5 h-5" />
          <span className="text-[10px] font-bold">Map</span>
        </button>

        {/* Central Report Action button */}
        <button
          onClick={() => navigate('/login')}
          className="flex flex-col items-center -mt-5"
        >
          <div className="w-12 h-12 rounded-full bg-[#5D866C] text-white flex items-center justify-center shadow-lg shadow-[#5D866C]/40 border-2 border-white">
            <Camera className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-bold text-gray-900 mt-0.5">Report</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('updates');
            scrollToSection('how-it-works');
          }}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'updates' ? 'text-[#5D866C]' : 'text-gray-500'
          }`}
        >
          <Bell className="w-5 h-5" />
          <span className="text-[10px] font-bold">Updates</span>
        </button>

        <button
          onClick={() => navigate('/login')}
          className={`flex flex-col items-center gap-1 ${
            activeTab === 'profile' ? 'text-[#5D866C]' : 'text-gray-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-bold">Profile</span>
        </button>
      </div>
    </div>
  );
};

/* ─── HERO MOCK CIVIC MAP COMPONENT ─── */
const HeroMockMap: React.FC<{ onMarkerClick: () => void }> = ({ onMarkerClick }) => {
  const [activeMarker, setActiveMarker] = useState<number>(1);

  return (
    <div className="relative w-full h-[460px] sm:h-[520px] bg-[#EEF2F6] rounded-3xl border border-gray-300/80 overflow-hidden shadow-2xl shadow-gray-400/20">
      {/* City Map SVG Background with Roads & Urban Blocks */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 600 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* City Background fill */}
        <rect width="600" height="520" fill="#EDF1F5" />

        {/* Green Parks */}
        <rect x="40" y="320" width="130" height="150" rx="16" fill="#DCECDD" stroke="#CBE0CD" strokeWidth="1" />
        <rect x="420" y="40" width="140" height="120" rx="16" fill="#DCECDD" stroke="#CBE0CD" strokeWidth="1" />
        <text x="70" y="400" fill="#587A65" fontSize="11" fontWeight="600" fontFamily="sans-serif">
          Semmozhi Poonga
        </text>
        <text x="445" y="105" fill="#587A65" fontSize="11" fontWeight="600" fontFamily="sans-serif">
          Anna Nagar Tower Park
        </text>

        {/* City Residential / Commercial Blocks */}
        <rect x="40" y="40" width="120" height="100" rx="12" fill="#E2E7ED" />
        <rect x="180" y="40" width="110" height="100" rx="12" fill="#E2E7ED" />
        <rect x="310" y="40" width="90" height="100" rx="12" fill="#E2E7ED" />

        <rect x="40" y="160" width="120" height="130" rx="12" fill="#E2E7ED" />
        <rect x="180" y="160" width="220" height="130" rx="12" fill="#DEE4EB" />
        <rect x="420" y="180" width="140" height="110" rx="12" fill="#E2E7ED" />

        <rect x="190" y="320" width="180" height="150" rx="12" fill="#E2E7ED" />
        <rect x="390" y="310" width="170" height="160" rx="12" fill="#E2E7ED" />

        {/* Water Canal / River Ribbon */}
        <path
          d="M-20 280 C 140 270, 240 330, 400 290 C 500 260, 560 300, 620 310"
          stroke="#C8DCF0"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <text x="450" y="275" fill="#6588A6" fontSize="10" fontWeight="500" fontFamily="sans-serif">
          Cooum River Corridor
        </text>

        {/* Primary Avenues / Roads */}
        <line x1="0" y1="150" x2="600" y2="150" stroke="#FFFFFF" strokeWidth="12" />
        <line x1="0" y1="150" x2="600" y2="150" stroke="#CBD5E1" strokeWidth="1" />
        <line x1="0" y1="150" x2="600" y2="150" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="8 8" />

        <line x1="0" y1="305" x2="600" y2="305" stroke="#FFFFFF" strokeWidth="14" />
        <line x1="0" y1="305" x2="600" y2="305" stroke="#CBD5E1" strokeWidth="1" />
        <line x1="0" y1="305" x2="600" y2="305" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="10 10" />

        {/* Cross Avenues */}
        <line x1="170" y1="0" x2="170" y2="520" stroke="#FFFFFF" strokeWidth="12" />
        <line x1="170" y1="0" x2="170" y2="520" stroke="#CBD5E1" strokeWidth="1" />

        <line x1="410" y1="0" x2="410" y2="520" stroke="#FFFFFF" strokeWidth="12" />
        <line x1="410" y1="0" x2="410" y2="520" stroke="#CBD5E1" strokeWidth="1" />

        {/* Subtle Street Names */}
        <text x="185" y="142" fill="#718096" fontSize="10" fontWeight="600" fontFamily="sans-serif">
          2nd Avenue • Anna Nagar
        </text>
        <text x="185" y="298" fill="#718096" fontSize="10" fontWeight="600" fontFamily="sans-serif">
          Poonamallee High Road
        </text>
        <text x="420" y="220" fill="#718096" fontSize="9" fontWeight="600" fontFamily="sans-serif" transform="rotate(90 420 220)">
          Grand Southern Trunk Rd
        </text>
      </svg>

      {/* Interactive Issue Markers */}
      {/* 🔴 Marker 1: Pothole */}
      <div
        onClick={() => setActiveMarker(1)}
        className="absolute left-[34%] top-[38%] -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
      >
        <div className="relative">
          <div className="absolute -inset-2 rounded-full bg-red-500/30 animate-ping" />
          <div className="w-8 h-8 rounded-full bg-red-500 border-2 border-white shadow-lg flex items-center justify-center text-white text-xs font-bold transition-transform group-hover:scale-125">
            <span className="w-2.5 h-2.5 rounded-full bg-white" />
          </div>
          <div className="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-gray-900/90 text-white text-[10px] font-semibold shadow-md pointer-events-none">
            🔴 Pothole
          </div>
        </div>
      </div>

      {/* 🟡 Marker 2: Garbage */}
      <div
        onClick={() => setActiveMarker(2)}
        className="absolute left-[68%] top-[28%] -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
      >
        <div className="relative">
          <div className="w-7 h-7 rounded-full bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center text-white text-xs font-bold transition-transform group-hover:scale-125">
            <span className="w-2 h-2 rounded-full bg-white" />
          </div>
          <div className="absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-gray-900/90 text-white text-[10px] font-semibold shadow-md pointer-events-none">
            🟡 Garbage
          </div>
        </div>
      </div>

      {/* 🔵 Marker 3: Water Leak */}
      <div
        onClick={() => setActiveMarker(3)}
        className="absolute left-[48%] top-[70%] -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
      >
        <div className="relative">
          <div className="absolute -inset-1.5 rounded-full bg-blue-500/30 animate-pulse" />
          <div className="w-7 h-7 rounded-full bg-blue-500 border-2 border-white shadow-lg flex items-center justify-center text-white text-xs font-bold transition-transform group-hover:scale-125">
            <span className="w-2 h-2 rounded-full bg-white" />
          </div>
          <div className="absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-gray-900/90 text-white text-[10px] font-semibold shadow-md pointer-events-none">
            🔵 Water Leak
          </div>
        </div>
      </div>

      {/* 🟢 Marker 4: Streetlight */}
      <div
        onClick={() => setActiveMarker(4)}
        className="absolute left-[82%] top-[62%] -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
      >
        <div className="relative">
          <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center text-white text-xs font-bold transition-transform group-hover:scale-125">
            <span className="w-2 h-2 rounded-full bg-white" />
          </div>
          <div className="absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-gray-900/90 text-white text-[10px] font-semibold shadow-md pointer-events-none">
            🟢 Streetlight
          </div>
        </div>
      </div>

      {/* ─── FLOATING UI PRODUCT CARDS ─── */}
      {/* 1. AI DETECTED CARD */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-30 max-w-[260px] sm:max-w-[280px] bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-gray-200/80 animate-float">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 rounded-xl bg-[#5D866C]/15 text-[#5D866C] flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5D866C]">
                AI DETECTED
              </span>
              <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                Potential match
              </span>
            </div>
            <div className="text-xs font-bold text-gray-900 truncate">
              Pothole near Anna Nagar
            </div>
            <p className="text-[11px] text-gray-500 mb-2">Critical road depth (~12cm)</p>
            <button
              onClick={onMarkerClick}
              className="text-[11px] font-bold text-[#5D866C] hover:text-[#4A6E57] flex items-center gap-1 group/btn"
            >
              <span>View Issue</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. COMMUNITY SUPPORT CARD */}
      <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-30 bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 shadow-xl border border-gray-200/80 animate-float-slow max-w-[270px]">
        <div className="flex items-center space-x-3">
          <div className="flex -space-x-2 overflow-hidden flex-shrink-0">
            <div className="w-7 h-7 rounded-full bg-[#5D866C] text-white flex items-center justify-center text-[10px] font-bold border-2 border-white">
              A
            </div>
            <div className="w-7 h-7 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold border-2 border-white">
              R
            </div>
            <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold border-2 border-white">
              K
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
              COMMUNITY SUPPORT
            </div>
            <div className="text-xs font-bold text-gray-900">
              127 citizens supporting
            </div>
          </div>
        </div>
      </div>

      {/* 3. SMART ROUTING CARD */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 max-w-[240px] bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 shadow-xl border border-gray-200/80 animate-float-delayed">
        <div className="flex items-start space-x-2.5">
          <div className="w-7 h-7 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Route className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
              SMART ROUTING
            </div>
            <div className="text-xs font-bold text-gray-900">
              Greater Chennai Corp.
            </div>
            <div className="text-[11px] text-gray-500">Roads Department</div>
          </div>
        </div>
      </div>

      {/* Bottom Right Map Legend Overlay */}
      <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-xl border border-gray-200/80 shadow-md text-[10px] font-semibold text-gray-600 hidden sm:flex items-center gap-3">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-500" /> Pothole
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> Garbage
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-blue-500" /> Water
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Lighting
        </div>
      </div>
    </div>
  );
};

/* ─── DUPLICATE DETECTION COMPARISON COMPONENT ─── */
const DuplicateDetectionComparison: React.FC<{ onSupport: () => void }> = ({ onSupport }) => {
  return (
    <div className="max-w-4xl mx-auto bg-gradient-to-b from-gray-50 to-white rounded-3xl border border-gray-200/90 shadow-xl overflow-hidden p-6 sm:p-10">
      <div className="grid md:grid-cols-11 gap-6 items-center">
        {/* Card 1: New Report (col-span-5) */}
        <div className="md:col-span-5 bg-white rounded-2xl p-6 border border-gray-200 shadow-sm relative space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-gray-100 text-gray-700">
              NEW REPORT
            </span>
            <span className="text-xs text-gray-400 font-medium flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Just now
            </span>
          </div>

          <div>
            <h4 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
              Large pothole near SRM Gate
            </h4>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
              Kattankulathur • Near Main Arch
            </p>
          </div>

          <div className="h-24 bg-gray-100 rounded-xl flex items-center justify-center border border-dashed border-gray-300 text-gray-400 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-gray-400" />
              <span>Incoming citizen photo attached</span>
            </div>
          </div>
        </div>

        {/* Center Indicator: AI Match Bridge (col-span-1) */}
        <div className="md:col-span-1 flex flex-col items-center justify-center py-2 md:py-0">
          <div className="flex md:flex-col items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#5D866C]/15 border border-[#5D866C]/30 text-[#5D866C] flex items-center justify-center font-bold text-sm shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-[10px] font-black tracking-tighter text-[#5D866C] whitespace-nowrap">
              AI MATCH
            </div>
          </div>
        </div>

        {/* Card 2: Existing Matched Issue (col-span-5) */}
        <div className="md:col-span-5 bg-[#5D866C]/5 rounded-2xl p-6 border-2 border-[#5D866C]/40 shadow-sm relative space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#5D866C] text-white">
              EXISTING ISSUE #1042
            </span>
            <span className="text-xs font-semibold text-[#5D866C] flex items-center gap-1">
              <ThumbsUp className="w-3.5 h-3.5" /> 84 Upvotes
            </span>
          </div>

          <div>
            <h4 className="text-base sm:text-lg font-bold text-gray-900 mb-1">
              Road damage near SRM entrance
            </h4>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#5D866C] flex-shrink-0" />
              GST Road, Potheri Zone
            </p>
          </div>

          {/* AI Metrics Badge Row */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="bg-white rounded-xl p-2.5 border border-[#5D866C]/20 text-center">
              <div className="text-[10px] font-bold text-gray-500 uppercase">Similarity</div>
              <div className="text-sm font-extrabold text-[#5D866C]">Similar report</div>
            </div>
            <div className="bg-white rounded-xl p-2.5 border border-[#5D866C]/20 text-center">
              <div className="text-[10px] font-bold text-gray-500 uppercase">Distance</div>
              <div className="text-sm font-extrabold text-gray-900">120m AWAY</div>
            </div>
          </div>

          <button
            onClick={onSupport}
            className="w-full py-2.5 bg-[#5D866C] hover:bg-[#4A6E57] text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center space-x-2 active:scale-98"
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>Support Existing Issue</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── LARGE MAP INTERACTIVE COMPONENT ─── */
const LargeMapInteractive: React.FC<{ categoryFilter: string; onOpenReport: () => void }> = ({
  categoryFilter,
  onOpenReport,
}) => {
  const issuesList = [
    {
      id: 'ISS-1',
      title: 'Major asphalt depression',
      category: 'pothole',
      categoryLabel: 'Road Pothole',
      badgeColor: 'bg-red-100 text-red-700 border-red-200',
      markerColor: '#EF4444',
      location: 'Anna Nagar West, 6th Main Rd',
      upvotes: 142,
      status: 'Assigned to Ward 104',
      time: '3 hours ago',
      x: '30%',
      y: '35%',
    },
    {
      id: 'ISS-2',
      title: 'Commercial garbage overflow',
      category: 'garbage',
      categoryLabel: 'Sanitation',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      markerColor: '#F59E0B',
      location: 'T. Nagar, South Usman Road',
      upvotes: 89,
      status: 'In Progress',
      time: '5 hours ago',
      x: '62%',
      y: '48%',
    },
    {
      id: 'ISS-3',
      title: 'Underground main water pipeline leakage',
      category: 'water',
      categoryLabel: 'Water Supply',
      badgeColor: 'bg-blue-100 text-blue-700 border-blue-200',
      markerColor: '#3B82F6',
      location: 'Velachery Bypass Road',
      upvotes: 215,
      status: 'Verified',
      time: '1 day ago',
      x: '78%',
      y: '72%',
    },
    {
      id: 'ISS-4',
      title: 'Dark zone: 4 non-functional streetlights',
      category: 'light',
      categoryLabel: 'Electrical',
      badgeColor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      markerColor: '#10B981',
      location: 'Adyar, Sardar Patel Road',
      upvotes: 63,
      status: 'Scheduled Repair',
      time: '2 days ago',
      x: '42%',
      y: '68%',
    },
  ];

  const filteredIssues =
    categoryFilter === 'all'
      ? issuesList
      : issuesList.filter((i) => i.category === categoryFilter);

  const [activeIssue, setActiveIssue] = useState(issuesList[0]);

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-stretch">
      {/* Big Map Canvas (col-span-8) */}
      <div className="lg:col-span-8 bg-[#EEF2F6] rounded-3xl border border-gray-300/80 min-h-[460px] sm:min-h-[520px] relative overflow-hidden shadow-lg flex flex-col justify-between">
        {/* Rich Map Vector Layout */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 800 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="800" height="600" fill="#EDF2F7" />

          {/* Zones */}
          <rect x="60" y="60" width="200" height="180" rx="20" fill="#E2E8F0" />
          <rect x="290" y="60" width="220" height="180" rx="20" fill="#E2E8F0" />
          <rect x="540" y="60" width="200" height="200" rx="20" fill="#DDE5EE" />

          <rect x="60" y="270" width="200" height="260" rx="20" fill="#D9EBDC" />
          <text x="90" y="380" fill="#4B7258" fontSize="13" fontWeight="bold">
            Guindy National Park Reserve
          </text>

          <rect x="290" y="270" width="220" height="260" rx="20" fill="#E2E8F0" />
          <rect x="540" y="290" width="200" height="240" rx="20" fill="#E2E8F0" />

          {/* Major High Traffic Highways */}
          <line x1="0" y1="255" x2="800" y2="255" stroke="#FFFFFF" strokeWidth="16" />
          <line x1="0" y1="255" x2="800" y2="255" stroke="#CBD5E1" strokeWidth="1.5" />
          <line x1="0" y1="255" x2="800" y2="255" stroke="#94A3B8" strokeWidth="1" strokeDasharray="12 12" />

          <line x1="275" y1="0" x2="275" y2="600" stroke="#FFFFFF" strokeWidth="16" />
          <line x1="275" y1="0" x2="275" y2="600" stroke="#CBD5E1" strokeWidth="1.5" />

          <line x1="525" y1="0" x2="525" y2="600" stroke="#FFFFFF" strokeWidth="16" />
          <line x1="525" y1="0" x2="525" y2="600" stroke="#CBD5E1" strokeWidth="1.5" />

          {/* Diagonal Arterial Road */}
          <line x1="0" y1="0" x2="800" y2="600" stroke="#FFFFFF" strokeWidth="12" />
          <line x1="0" y1="0" x2="800" y2="600" stroke="#CBD5E1" strokeWidth="1" />
        </svg>

        {/* Dynamic Markers on Map */}
        {filteredIssues.map((issue) => {
          const isSelected = activeIssue.id === issue.id;
          return (
            <div
              key={issue.id}
              onClick={() => setActiveIssue(issue)}
              className="absolute z-20 cursor-pointer group"
              style={{ left: issue.x, top: issue.y, transform: 'translate(-50%, -50%)' }}
            >
              <div className="relative flex flex-col items-center">
                {isSelected && (
                  <div
                    className="absolute -inset-3 rounded-full animate-ping opacity-40"
                    style={{ backgroundColor: issue.markerColor }}
                  />
                )}
                <div
                  className={`w-9 h-9 rounded-full border-2 border-white shadow-xl flex items-center justify-center text-white text-xs font-bold transition-transform ${
                    isSelected ? 'scale-125 ring-4 ring-black/10' : 'group-hover:scale-110'
                  }`}
                  style={{ backgroundColor: issue.markerColor }}
                >
                  <MapPin className="w-4 h-4" />
                </div>
                <div
                  className={`mt-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-bold shadow-md whitespace-nowrap transition-all ${
                    isSelected ? 'bg-gray-950 text-white' : 'bg-white/90 text-gray-800'
                  }`}
                >
                  {issue.title}
                </div>
              </div>
            </div>
          );
        })}

        {/* Top Floating Map Search / Location Bar */}
        <div className="relative z-30 p-4 sm:p-6 flex items-center justify-between">
          <div className="bg-white/95 backdrop-blur-md px-4 py-2 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-2">
            <Search className="w-4 h-4 text-gray-400" />
            <span className="text-xs font-semibold text-gray-700">Greater Chennai Metropolitan Zone</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
              Live
            </span>
          </div>
        </div>

        {/* Bottom Floating Map Summary Footer */}
        <div className="relative z-30 p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-t from-gray-900/10 to-transparent">
          <div className="bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-gray-200 shadow-md text-xs font-semibold text-gray-700 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            <span>Click any marker to inspect community telemetry</span>
          </div>
          <button
            onClick={onOpenReport}
            className="px-4 py-2 bg-gray-950 text-white text-xs font-bold rounded-xl shadow-md hover:bg-gray-800 transition-colors flex items-center gap-1.5"
          >
            <span>Open Issue Feed</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Side Complaint Detail Card (col-span-4) */}
      <div className="lg:col-span-4 bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/90 shadow-md flex flex-col justify-between space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${activeIssue.badgeColor}`}>
              {activeIssue.categoryLabel}
            </span>
            <span className="text-xs text-gray-500 font-medium">{activeIssue.time}</span>
          </div>

          <h3 className="text-xl font-bold text-gray-950 leading-snug">{activeIssue.title}</h3>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-start gap-2 text-xs text-gray-600">
              <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
              <span>{activeIssue.location}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <span>Status: <strong className="text-gray-900">{activeIssue.status}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Users className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <span>Community Impact: <strong className="text-gray-900">{activeIssue.upvotes} Citizens Upvoted</strong></span>
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Mini Progress Bar for this issue */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold">
              <span className="text-gray-500 uppercase">Resolution Progress</span>
              <span className="text-[#5D866C]">70% Complete</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="w-[70%] h-full bg-[#5D866C] rounded-full" />
            </div>
          </div>
        </div>

        <div className="pt-4 space-y-2">
          <button
            onClick={onOpenReport}
            className="w-full py-3 bg-[#5D866C] hover:bg-[#4A6E57] text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-[#5D866C]/20 flex items-center justify-center space-x-2"
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>Upvote ({activeIssue.upvotes})</span>
          </button>
          <button
            onClick={onOpenReport}
            className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-xl transition-colors text-center"
          >
            View Full Complaint Dossier
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── LIFECYCLE TRACKER COMPONENT ─── */
const LifecycleTracker: React.FC = () => {
  const steps = [
    {
      name: 'Reported',
      desc: 'Citizen captures photo & coordinates',
      status: 'complete',
      actor: 'Citizen App',
    },
    {
      name: 'Verified',
      desc: 'AI detects severity & checks duplicate',
      status: 'complete',
      actor: 'Vision Engine',
    },
    {
      name: 'Assigned',
      desc: 'Dispatched to responsible zone authority',
      status: 'complete',
      actor: 'Routing Gateway',
    },
    {
      name: 'In Progress',
      desc: 'Field engineering crew deployed',
      status: 'active',
      actor: 'Municipal Team',
    },
    {
      name: 'Resolved',
      desc: 'Verified fix & community closed',
      status: 'pending',
      actor: 'Citizen Verified',
    },
  ];

  return (
    <div className="bg-[#FBFBF9] rounded-3xl p-6 sm:p-10 border border-gray-200/90 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 relative">
        {steps.map((step, idx) => (
          <div key={idx} className="relative flex flex-col items-center text-center space-y-3">
            {/* Step Icon */}
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all shadow-sm ${
                step.status === 'complete'
                  ? 'bg-[#5D866C] text-white'
                  : step.status === 'active'
                  ? 'bg-blue-600 text-white ring-4 ring-blue-100 animate-pulse'
                  : 'bg-gray-200 text-gray-400'
              }`}
            >
              {step.status === 'complete' ? (
                <Check className="w-6 h-6" strokeWidth={2.6} />
              ) : (
                <span>0{idx + 1}</span>
              )}
            </div>

            <div>
              <h4 className="text-base font-bold text-gray-950">{step.name}</h4>
              <span className="text-[11px] font-semibold text-[#5D866C]">{step.actor}</span>
              <p className="text-xs text-gray-500 mt-1">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
