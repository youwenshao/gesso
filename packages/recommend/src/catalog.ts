import type { Intervention, PriorityId, Tier } from "@gesso/schema";

/**
 * Shared daily-care items. Region is assigned at selection time:
 * the earliest selected skin priority in PRIORITIES order.
 */
export const FOUNDATION: readonly Omit<Intervention, "region">[] = [
  {
    id: "gesso-foundation-spf",
    tier: 1,
    venue: "home",
    name: "Tinted mineral sunscreen",
    summary: "Daily tinted broad-spectrum mineral sunscreen as the base.",
    risk: "low",
    reversibility: "stop anytime",
    evidence: "uncited",
    foundation: true,
  },
  {
    id: "gesso-foundation-barrier",
    tier: 1,
    venue: "home",
    name: "Barrier first",
    summary:
      "Keep the skin comfortable before stronger topicals, and pause new actives on broken or irritated skin.",
    risk: "low",
    reversibility: "stop anytime",
    evidence: "uncited",
    foundation: true,
  },
];

function entry(item: {
  id: string;
  region: PriorityId;
  tier: Tier;
  name: string;
  summary: string;
  risk: string;
  reversibility: string;
  foundation?: boolean;
}): Intervention {
  return {
    id: item.id,
    region: item.region,
    tier: item.tier,
    venue: item.tier <= 2 ? "home" : "clinic",
    name: item.name,
    summary: item.summary,
    risk: item.risk,
    reversibility: item.reversibility,
    evidence: "uncited",
    foundation: item.foundation ?? false,
  };
}

/** One educational item per catalog bullet. Tier 3–4 names stay out of tier 1–2 copy. */
export const CATALOG: readonly Intervention[] = [
  entry({
    id: "gesso-upper-third-fringe",
    region: "upper_third",
    tier: 1,
    name: "Fringe and frame",
    summary: "A fringe or bangs, and choosing a frame, change how tall the forehead reads.",
    risk: "Low. This is a haircut and eyewear choice.",
    reversibility: "Change the haircut or frame anytime.",
  }),
  entry({
    id: "gesso-upper-third-medication",
    region: "upper_third",
    tier: 2,
    name: "Pattern-hair-loss medication discussion",
    summary:
      "A clinician-guided discussion of pattern-hair-loss medication. Examples a clinician may discuss include finasteride, dutasteride, and minoxidil.",
    risk: "A clinician reviews whether a medication fits the person before any prescription.",
    reversibility: "Stopping is decided with the prescribing clinician.",
  }),
  entry({
    id: "gesso-upper-third-extraction",
    region: "upper_third",
    tier: 3,
    name: "Follicular unit extraction or transplantation",
    summary:
      "A follicular unit extraction or transplantation relocates follicles. A surgeon explains candidacy.",
    risk: "Graft loss, scarring, and an uneven result.",
    reversibility: "Moved follicles stay. Further surgery would be required to change the result.",
  }),
  entry({
    id: "gesso-upper-third-advancement",
    region: "upper_third",
    tier: 4,
    name: "Surgical hairline advancement flap",
    summary: "A surgical hairline advancement flap moves hair-bearing scalp to change the hairline.",
    risk: "Scarring, hairline distortion, numbness, and wound problems.",
    reversibility: "Surgery. It is not undone by stopping a home product.",
  }),

  entry({
    id: "gesso-midface-optical",
    region: "midface",
    tier: 1,
    name: "Hair and frame for midface length",
    summary: "Hair and frame choices change how long the midface reads. Optical only.",
    risk: "Low.",
    reversibility: "Change the hair or frame anytime.",
  }),
  entry({
    id: "gesso-midface-hyaluronic",
    region: "midface",
    tier: 3,
    name: "Deep periosteal midface hyaluronic acid",
    summary: "Deep periosteal midface hyaluronic acid is a clinic procedure a clinician would discuss.",
    risk: "Includes migration as a risk, along with bruising, nodules, and vessel injury.",
    reversibility: "The product can often be dissolved. Migration still needs a clinician.",
  }),
  entry({
    id: "gesso-midface-le-fort",
    region: "midface",
    tier: 4,
    name: "Le Fort I osteotomy",
    summary: "Le Fort I osteotomy is jaw surgery a surgeon would sequence, not a suggestion to have it.",
    risk: "Bleeding, nerve injury, bite change, and a long recovery.",
    reversibility: "Bone movement is surgical and is not reversed at home.",
  }),

  entry({
    id: "gesso-brows-optical",
    region: "brows_canthal",
    tier: 1,
    name: "Brow shape, liner, and concealer",
    summary: "Brow shape, upward-angled liner, and concealer change how the brow and outer eye read.",
    risk: "Low. Makeup can sting the eye area.",
    reversibility: "Remove anytime.",
  }),
  entry({
    id: "gesso-brows-topical",
    region: "brows_canthal",
    tier: 2,
    name: "Caffeine, retinoid-class care, and sleep",
    summary:
      "Topical caffeine. A retinoid-class product only after sunscreen and barrier are in place. Prostaglandin analogues such as bimatoprost only as something a clinician may discuss. Sleep.",
    risk: "Topicals can irritate. Analogue effects, including iris color, belong in a clinician discussion.",
    reversibility: "Stop home topicals anytime. Stop a prescription analogue with the prescribing clinician.",
    foundation: false,
  }),
  entry({
    id: "gesso-brows-neuromodulator",
    region: "brows_canthal",
    tier: 3,
    name: "Neuromodulator brow lift",
    summary: "A neuromodulator brow lift is a clinic procedure that changes brow position.",
    risk: "Brow or eyelid droop, asymmetry, and headache. The effect fades.",
    reversibility: "The effect wears off over months.",
  }),
  entry({
    id: "gesso-brows-oculoplastic",
    region: "brows_canthal",
    tier: 4,
    name: "Blepharoplasty and canthopexy or canthoplasty",
    summary: "Named as oculoplastic surgery: blepharoplasty, and canthopexy or canthoplasty.",
    risk: "Scarring, dry eye, lid malposition, and bleeding.",
    reversibility: "Surgical. A later change means further surgery.",
  }),

  entry({
    id: "gesso-under-eye-concealer",
    region: "under_eye",
    tier: 1,
    name: "Concealer and optical coverage",
    summary: "Concealer and optical coverage soften shadow under the eye.",
    risk: "Low. Makeup can irritate thin skin.",
    reversibility: "Remove anytime.",
  }),
  entry({
    id: "gesso-under-eye-topical",
    region: "under_eye",
    tier: 2,
    name: "Caffeine and a retinoid-class product",
    summary: "Topical caffeine and a retinoid-class product after sunscreen and barrier are in place.",
    risk: "Irritation and dryness on thin skin.",
    reversibility: "Stop anytime.",
    foundation: false,
  }),
  entry({
    id: "gesso-under-eye-hyaluronic",
    region: "under_eye",
    tier: 3,
    name: "Infraorbital hyaluronic acid",
    summary: "Infraorbital hyaluronic acid is a clinic option a clinician would discuss for the tear trough.",
    risk: "Includes vascular risk, with vessel compromise, swelling, color change, and nodules.",
    reversibility: "The product can often be dissolved. Vessel injury needs urgent care.",
  }),
  entry({
    id: "gesso-under-eye-surgery",
    region: "under_eye",
    tier: 4,
    name: "Lower blepharoplasty or tear-trough implant",
    summary: "Lower blepharoplasty with fat repositioning, and a tear-trough implant, are surgical options.",
    risk: "Scarring, lid malposition, dry eye, and problems related to an implant.",
    reversibility: "Surgical. Removal or revision is another operation.",
  }),

  entry({
    id: "gesso-nose-optical",
    region: "nose",
    tier: 1,
    name: "Optical contour and bridge height",
    summary: "Optical contour and eyewear bridge height change how the nose reads.",
    risk: "Low.",
    reversibility: "Change or remove the frames anytime.",
  }),
  entry({
    id: "gesso-nose-liquid",
    region: "nose",
    tier: 3,
    name: "Liquid rhinoplasty",
    summary: "Liquid rhinoplasty is a clinic procedure that changes nasal contour.",
    risk: "Includes vascular occlusion and tissue necrosis, and in rare cases vision loss.",
    reversibility: "Depends on the product. Vascular occlusion needs emergency care, not home care.",
  }),
  entry({
    id: "gesso-nose-septorhinoplasty",
    region: "nose",
    tier: 4,
    name: "Structural septorhinoplasty",
    summary: "Structural septorhinoplasty reshapes nasal cartilage and bone, including the airway.",
    risk: "Bleeding, breathing change, scarring, and revision surgery.",
    reversibility: "Surgical. Revision is another operation.",
  }),

  entry({
    id: "gesso-lips-color",
    region: "lips",
    tier: 1,
    name: "Liner and color",
    summary: "Liner and color change how the lip border and fullness read.",
    risk: "Low. Lip color can irritate.",
    reversibility: "Remove anytime.",
  }),

  entry({
    id: "gesso-jaw-optical",
    region: "jaw",
    tier: 1,
    name: "Hair volume and a stubble fade",
    summary: "Hair volume that balances width, and a stubble fade, change how wide the jaw reads.",
    risk: "Low.",
    reversibility: "Change the haircut anytime.",
  }),
  entry({
    id: "gesso-jaw-composition",
    region: "jaw",
    tier: 2,
    name: "Body-composition change",
    summary:
      "Body-composition change can alter how wide the lower face looks. Chewing practice is moderate and uncertain evidence, not a promise of bone change.",
    risk: "Aggressive chewing can strain the jaw joint. Weight change is not specific to the jawbone.",
    reversibility: "Eating and activity can change. Bone shape is not a promised result.",
  }),
  entry({
    id: "gesso-jaw-clinic",
    region: "jaw",
    tier: 3,
    name: "Masseter botulinum toxin and jaw-border hyaluronic acid",
    summary:
      "Masseter botulinum toxin for a slimmer jaw, and hyaluronic acid along the jaw border, are clinic options.",
    risk: "Chewing weakness and a change in smile can follow toxin treatment. Hyaluronic acid adds vessel injury and nodule risk.",
    reversibility: "Toxin effects wear off. Hyaluronic acid can often be dissolved.",
  }),
  entry({
    id: "gesso-jaw-skeletal",
    region: "jaw",
    tier: 4,
    name: "Custom mandibular implant or V-line ostectomy",
    summary: "A custom mandibular implant, or ostectomy / V-line surgery, changes the jaw bone.",
    risk: "Nerve injury, asymmetry, and a long recovery.",
    reversibility: "Surgical. Revision or removal is another operation.",
  }),

  entry({
    id: "gesso-chin-hair",
    region: "chin",
    tier: 1,
    name: "Facial hair along the chin",
    summary: "Facial hair that lengthens the chin and tapers the cheeks.",
    risk: "Low. Ingrown hairs are possible.",
    reversibility: "Shave or reshape anytime.",
  }),
  entry({
    id: "gesso-chin-composition",
    region: "chin",
    tier: 2,
    name: "Body-composition change under the chin",
    summary: "Body-composition change aimed at fullness under the chin.",
    risk: "The change is gradual and is not limited to the area under the chin.",
    reversibility: "Eating and activity can change.",
  }),
  entry({
    id: "gesso-chin-product",
    region: "chin",
    tier: 3,
    name: "Chin hyaluronic acid or calcium hydroxylapatite",
    summary:
      "Hyaluronic acid or calcium hydroxylapatite at the chin. The result is product-dependent, and hyaluronic acid is reversible with hyaluronidase.",
    risk: "Vessel injury, nodules, and asymmetry. The two products do not behave the same way.",
    reversibility: "Hyaluronic acid is reversible with hyaluronidase. Calcium hydroxylapatite is not reversed the same way.",
  }),
  entry({
    id: "gesso-chin-skeletal",
    region: "chin",
    tier: 4,
    name: "Sliding genioplasty or chin implant",
    summary:
      "Sliding genioplasty or a chin implant. Bilateral sagittal split osteotomy is jaw surgery a surgeon sequences when the jaws are part of the same plan.",
    risk: "Nerve injury, asymmetry, hardware problems, and a long recovery.",
    reversibility: "Surgical. Revision or removal is another operation.",
  }),

  entry({
    id: "gesso-neck-optical",
    region: "neck",
    tier: 1,
    name: "Collar, hair, and posture",
    summary: "Collar, hair, and posture work as optical framing only.",
    risk: "Low.",
    reversibility: "Change clothing, hair, or posture anytime.",
  }),
  entry({
    id: "gesso-neck-composition",
    region: "neck",
    tier: 2,
    name: "Body-composition change for submental fullness",
    summary: "Body-composition change for fullness under the chin.",
    risk: "The change is gradual and is not limited to the neck.",
    reversibility: "Eating and activity can change.",
  }),
  entry({
    id: "gesso-neck-platysmaplasty",
    region: "neck",
    tier: 4,
    name: "Platysmaplasty",
    summary: "A platysmaplasty is surgery for structural neck laxity.",
    risk: "Bleeding, nerve injury, scarring, and an uneven contour.",
    reversibility: "Surgical. Revision is another operation.",
  }),

  entry({
    id: "gesso-evenness-corrector",
    region: "evenness",
    tier: 1,
    name: "Color-corrector",
    summary: "A color-corrector offsets a spot or a shadow before other color. It does not change pigment.",
    risk: "Low. Makeup can irritate.",
    reversibility: "Remove anytime.",
    foundation: false,
  }),
  entry({
    id: "gesso-evenness-topical",
    region: "evenness",
    tier: 2,
    name: "Retinoid-class or pigment topical",
    summary:
      "Clinician-guided topicals for uneven pigment. A clinician may discuss a retinoid-class product, azelaic acid, hydroquinone, tranexamic acid, or ascorbic acid.",
    risk: "Irritation, dryness, and easier sunburn. These products are clinician-guided.",
    reversibility: "Stop with the clinician who suggested the product.",
    foundation: false,
  }),
  entry({
    id: "gesso-evenness-picosecond",
    region: "evenness",
    tier: 3,
    name: "Picosecond laser for pigment",
    summary: "A picosecond laser for pigment. A clinician matches the device to the skin.",
    risk: "Burns, darker or lighter patches, and scarring.",
    reversibility: "Color change from a light device can last.",
  }),

  entry({
    id: "gesso-redness-corrector",
    region: "redness",
    tier: 1,
    name: "Green-neutralizing corrector",
    summary: "A green-neutralizing corrector optically cancels redness.",
    risk: "Low. Makeup can irritate.",
    reversibility: "Remove anytime.",
    foundation: false,
  }),
  entry({
    id: "gesso-redness-azelaic",
    region: "redness",
    tier: 2,
    name: "Azelaic acid",
    summary: "Azelaic acid as a clinician-guided option for visible redness.",
    risk: "Stinging and dryness.",
    reversibility: "Stop anytime.",
    foundation: false,
  }),
  entry({
    id: "gesso-redness-vessels",
    region: "redness",
    tier: 3,
    name: "Pulsed-dye laser or IPL",
    summary: "Pulsed-dye laser or IPL for visible vessels.",
    risk: "Burns, bruising, pigment change, and scarring.",
    reversibility: "Vessel changes can last. Complications need a clinician.",
  }),

  entry({
    id: "gesso-texture-retinoid",
    region: "texture",
    tier: 2,
    name: "Retinoid-class topical",
    summary: "A retinoid-class topical after sunscreen and barrier are in place.",
    risk: "Irritation, dryness, and easier sunburn.",
    reversibility: "Stop anytime.",
    foundation: false,
  }),
  entry({
    id: "gesso-texture-resurfacing",
    region: "texture",
    tier: 3,
    name: "Ablative resurfacing",
    summary: "Ablative resurfacing treats the skin surface in clinic.",
    risk: "Includes downtime and scarring risk, plus pigment change and infection.",
    reversibility: "Scarring can last.",
  }),
  entry({
    id: "gesso-texture-facelift",
    region: "texture",
    tier: 4,
    name: "Deep-plane facelift",
    summary: "A deep-plane facelift is surgery for structural laxity, not a texture treatment.",
    risk: "Nerve injury, bleeding, scarring, and a long recovery.",
    reversibility: "Surgical. Revision is another operation.",
  }),
];
