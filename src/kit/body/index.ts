/**
 * The creature toolkit: rounded, jointed, cel-shaded living things. See each file for its frame and tags.
 * - shapes: blob (egg/ellipsoid), capsule (seamless limb segment), bone (knobbed ends, for anatomy), pillow, cone,
 *   petal, fan, onSurface, aim
 * - coat: painted colour masks (patches, belly, stripes, blush) for blob parts
 * - digits + paws + paw: jointed digits, ready paw/foot/hand specs, the <Paw> part, pawClash joint check
 * - limb: <Limb>, <Chain>, limbEnd, levelEnd; extras: <Tail>, <Wing>, <Fin>; head: <Head>
 * - rig: <Creature> from a CreatureSpec, grounded automatically; motion: frame-driven helpers
 * - presets: Cat, Dog, Bear, Panda, Monkey, Rabbit, Bird, Fish, HumanHand (and their spec makers)
 */
export * from "./shapes";
export * from "./coat";
export * from "./digits";
export * from "./paws";
export * from "./paw";
export * from "./limb";
export * from "./extras";
export * from "./head";
export * from "./rig";
export * from "./motion";
export * from "./presets/quads";
export * from "./presets/sitters";
export * from "./presets/bird";
export * from "./presets/fish";
export * from "./presets/hand";
