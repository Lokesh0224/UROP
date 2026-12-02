"""Generate a balanced, explicitly synthetic duplicate-pair benchmark."""
import argparse
import csv
import random
from pathlib import Path

from common import load_data, save_json

# Each triple describes one issue, not merely a shared municipal category.
ISSUES = [
    ("pothole", "a deep pothole is damaging vehicles", "there is a large hole in the road", "the road surface has a dangerous crater"),
    ("streetlight", "the streetlight does not turn on at night", "a street lamp stays dark after sunset", "the public light is broken and the area is dark"),
    ("garbage", "uncollected rubbish is piled on the pavement", "a heap of household waste has not been cleared", "garbage bags are accumulating beside the walkway"),
    ("drain", "the storm drain is blocked by debris", "a clogged rainwater drain cannot carry water", "the drainage inlet is obstructed and needs cleaning"),
    ("water_leak", "a drinking water pipe is leaking continuously", "clean water is escaping from a broken supply pipe", "the municipal water line has burst and is wasting water"),
    ("sewage", "sewage is overflowing from a manhole", "foul wastewater is coming out of the sewer cover", "the sewer is spilling dirty water onto the street"),
    ("footpath", "the footpath has broken paving slabs", "damaged pavement tiles make walking unsafe", "the pedestrian walkway has cracked and loose slabs"),
    ("signal", "the traffic signal is stuck on red", "the traffic lights never change from the red phase", "a malfunctioning signal keeps showing a red light"),
    ("tree", "a fallen tree is blocking the carriageway", "a tree has fallen across the road", "vehicles cannot pass because a collapsed tree blocks the street"),
    ("bin", "the public rubbish bin has a broken lid", "the lid on the municipal waste container is damaged", "the street litter bin cannot be closed because its cover is broken"),
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    path = Path(args.output)
    if path.exists():
        parser.error("output already exists")
    rng = random.Random(args.seed)
    adjectives = ["Amber", "Cedar", "Maple", "Lotus", "Silver", "Jasmine", "Coral", "Willow", "Orchid", "Emerald"]
    nouns = ["Grove", "Gardens", "Heights", "Park", "Square", "Colony", "Enclave", "Nagar", "Avenue", "Layout"]
    places = [f"{a} {n}" for a in adjectives for n in nouns]
    rng.shuffle(places)
    rows = []
    for index, place in enumerate(places):
        issue = ISSUES[index % len(ISSUES)]
        _, first, second, third = issue
        # Each scenario is isolated: all incident variants and negative locations
        # belong to its group; exact anchor text is reused only within that group.
        site = f"at {place}, beside the community hall"
        anchor = f"Please inspect: {first} {site}."
        positives = [f"{second.capitalize()} {site}.",
                     f"{site.capitalize()}, {third}.",
                     f"Residents report that {first} {site}. Please send a crew.",
                     f"Can the council help? {second.capitalize()} {site}.",
                     f"Complaint from {place}: {third} beside the community hall."]
        # Similar wording at another location describes a different incident.
        negatives = [f"Please inspect: {first} at {place}, beside the railway station.",
                     f"{second.capitalize()} at {place}, outside the district hospital.",
                     f"{third.capitalize()} at {place}, next to the bus depot."]
        others = rng.sample([x for x in ISSUES if x != issue], 2)
        negatives += [f"Please inspect: {other[1]} {site}." for other in others]
        for label, texts in ((1, positives), (0, negatives)):
            rows.extend({"text_a": anchor, "text_b": text, "label": label,
                         "group_id": f"synthetic_scenario_{index:03d}"} for text in texts)
    rng.shuffle(rows)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["text_a", "text_b", "label", "group_id"])
        writer.writeheader()
        writer.writerows(rows)
    splits, manifest = load_data(path, args.seed)
    save_json(path.with_suffix(".metadata.json"), {
        "synthetic": True, "method": "deterministic hand-authored templates; no LLM generation",
        "generator": "generate_seed_data.py", "seed": args.seed,
        "rows": len(rows), "independent_scenarios": len(places),
        "positive_pairs": 500, "negative_pairs": 500,
        "label_rule": "Same issue and exact landmark = duplicate; different landmark or issue = distinct.",
        "review": "Rule-derived labels; no independent human annotation or municipal review.",
        "limitations": ["Templates and landmark vocabulary are shared across splits.",
                       "Synthetic landmarks are assumed to be distinct and do not have coordinates.",
                       "Balanced class prevalence is artificial.",
                       "No claim of real-world accuracy or template-disjoint generalization."],
        "split": manifest,
        "split_labels": {name: {str(label): sum(r['label'] == label for r in subset)
                                for label in (0, 1)} for name, subset in splits.items()}})
    print(f"Generated {len(rows)} synthetic pairs: {manifest['counts']}")


if __name__ == "__main__":
    main()
