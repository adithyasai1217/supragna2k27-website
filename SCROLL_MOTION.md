# Fixed-length scroll motion - 8 December 2026

The scrolling renderer used a 15.89386 x body-width spine range inherited from the earlier straight dragon. The current model maps its -0.79 tail anchor to its 0.685 neck anchor at a 0.14 body-width scale: its natural range is 10.535714 x body width. The old nominal range was about 1.51 times the natural one, before additional length variation from route smoothing and the swimming wave.

Scrolling now uses the current model's natural range. Both before and after the swimming wave, fixed-distance samples are taken backwards from the head. Smoothing a bend therefore extends the trailing route, rather than shrinking the animal; adding a wave no longer stretches it. The head stays on the route, with its size unchanged. The body is intentionally more compact than the old stretched silhouette.

The route waypoints, colours, original model and textures, limb/jaw/eye animations and transition playback are preserved. Desktop transition spacing uses the existing default; only scrolling opts into the natural body length. During sharp bends, chord sampling can shorten the centreline slightly; it never extends adjacent samples beyond their allotted length. This is a fixed-length curve treatment, not a full physical muscle simulation.

Validation: 53 tests passed, including actual rig sampling across 120 changing poses at phone/desktop widths, endpoint anchoring, duplicate route points and tail extension. Existing articulation, circle waypoints, full-tail transition and payment/security checks passed. Build and lint passed. Native Chromium About checks at 390 and 1440 px exercised forward/reverse stops and visual screenshots; the fixed centreline remained approximately 98.8-100% of its intended length on sampled phone stops and 99.97-100% on sampled desktop stops. Short chord lengths through a bend are expected; the previous 51% nominal elongation is removed.


## Local bend and rotation follow-up

The owner's screenshots exposed a separate problem: fixed total length still allowed tight local hairpin bends and inconsistent rotation between neighbouring joints. The scrolling centreline is now reconstructed from the head with exact segment lengths and minimum radii of 5.5 body widths in the neck, 3.5 in the torso and 2.75 in the tail. The head remains on the original waypoint; the trailing body is allowed to leave the route to make a broader turn. This intentionally trades exact tail adherence to old waypoints for a less folded silhouette.

Joint frames now propagate from the neck down the spine using parallel transport, with a bounded roll correction per section. Opposing camera-facing normals rotate continuously rather than being linearly blended through a collapsed frame. The authored head profile remains, as do the original jaw, pupil, limb and tail-detail animation. This changes only scroll posing; transition playback and desktop crossing geometry are untouched.

Validation: 56 tests passed. New tests assert exact local spacing, maximum hairpin turning angles, orthonormal joint frames, bounded relative roll and smooth head rotation through an opposing-normal blend in both directions. Existing About head-continuity/profile tests pass. Browser checks at 390/1440 px on About and Events retained the waypoint head anchors and measured full centreline length within floating-point tolerance. A 1280 px intermediate Science-to-Management pose was visually inspected to check the neck and trailing bend between badges, rather than only at hidden waypoint poses.

These limits reduce pinching caused by the scroll controller. The supplied mesh still uses linear blend skinning and its authored mane/tuft weights; the change does not claim perfectly rigid surfaces at every animated vertex.


## Restore the long silhouette and calm following motion

The owner rejected the shortened silhouette and the erratic motion of the positional bend solver. Scrolling again uses the established 15.89386 x body-width range, kept constant rather than varying through each turn. Head size is unchanged. This is the deliberately long website silhouette, not a claim of unmodified source proportions.

The bend limiter now follows each route segment's direction. It no longer steers toward the segment's absolute position from the reconstructed tail, which could place its target behind it and abruptly reverse a turn. A regression test varies route-sample spacing while keeping the same headings and proves the resulting body pose stays identical. The scroll body-wave period increases from 2.85 to 4.2 seconds; authored jaw/leg animation and transition timing remain unchanged. Local spacing and turn/roll limits remain active.

Scroll headings also ease toward their new direction with a 125 ms time constant near the head and a gentler trailing response toward the tail. The head position remains on its route and segment lengths remain fixed; only the change of heading is damped. Reduced-motion poses and transition posing bypass this follow-through.

Heading changes are additionally capped at 2.4 radians/second near the head and lower rates toward the tail, preventing a large scroll jump from turning the whole body in a single frame.

This restoration passed 59 tests, build and lint, including sudden heading/profile changes, delayed tail response, fixed body length and unchanged transition/articulation checks.


## Point-to-point scroll travel

At the owner's request, route progress now eases independently between consecutive marked anchors with a reversible quintic interpolation. It reaches each anchor exactly, with zero progress velocity/acceleration at the boundary, then departs toward the next point as scrolling continues. The extra route follower and delayed body-heading chase are removed so the dragon no longer drifts through a second motion system after a scroll reversal. Long silhouette, fixed spacing, local turn limits, joint roll correction and authored detail animation remain. This is scroll-controlled travel, not autonomous timed travel after a click.

Validation: 61 tests passed, including exact anchor arrival in both directions, monotonic travel, no boundary overshoot and settling near each anchor. Build and lint passed.


## Smooth turning refinement

Route headings are filtered over neighbouring samples before driving the skull and spine, reducing reactions to short spline kinks at anchors. Neck/torso/tail bend radii transition continuously instead of switching at fixed stations. A smooth angular saturation replaces the hard bend threshold so entering/leaving the limit does not introduce a curvature step. Point-to-point progress, head anchors, long fixed body length, existing profile correction and transition rendering remain. Tests cover isolated route kinks, continuous radius changes and all prior spacing/rotation constraints.


## Rotate on the route rather than relocating the body

The owner identified that the latest bend solver moved the body onto a different path instead of rotating through its turn. Active scroll posing no longer reconstructs its centreline from filtered/limited headings. It retains the route's fixed-length samples and head anchor. Quaternion interpolation now smooths each joint's facing direction in time, with a 3 rad/s ceiling and a 12/s exponential response; route positions are not interpolated or translated by that rotation. Reduced motion resolves directly. Existing transported roll, detail animation, point-to-point progression and long silhouette remain.

The old boundedSpine utility is retained for existing regression evidence, but is no longer the live scroll pose solver. Its local-radius claims above describe earlier implementations, not this active route-following mode. Exact route adherence can produce tighter bends than that reconstruction; this change prioritizes the owner's requested path fidelity and smooth rotation. New tests prove bounded gradual facing changes, reversal/reduced-motion handling, and exact agreement between actual rig centreline and fixed route samples.


## Correct visible folds after route-rotation experiment

The owner's Management screenshot demonstrated a severe regression: tight route curvature plus independently smoothed tangent frames sheared the skin into ribbon-like folds. The active pose now uses one safe centreline for both position and facing. Its turning radii broaden smoothly from 4 body widths at the tail through 5 in the torso to 7 in the neck. Each joint's tangent comes directly from that same curve. Parallel transport carries the head's roll down the body without independently forcing each section toward a camera-facing roll, avoiding torsion between neighbouring bones.

The head still follows the point-to-point anchors and body length is unchanged. The trailing body must make a broad arc rather than hug the tight badge-to-badge route. This intentionally supersedes the exact-centreline adherence experiment above. Live routeDirection smoothing is removed; the helper remains only as isolated regression history. The actual-rig regression now checks that every positional tangent matches its facing tangent rather than validating a detached orientation.


## Travel-responsive life animation

The armature is a joint rig, not a muscle/soft-tissue simulation. The previous visible detail animation repeated a fixed stroke regardless of whether the dragon was resting or travelling. Scroll motion now supplies route speed (in body widths/second) to a shared locomotion state. Effort builds over roughly 200 ms, settles more slowly, and reaches the tail through a second delayed response. Body-wave strength and cadence respond to effort; idle motion remains softer. Paws use an asymmetric power/recovery stroke and draw in slightly during travel, with left/right and front/rear phase offsets. Breathing uses a slower 4.6-second rhythm in this mode. Authored hair, pupils/blinks, jaw and original geometry are retained.

This does not change body length, path control, safe centreline construction or transition animation. Reduced motion freezes locomotion. Desktop/mobile transitions do not supply travel speed and retain their previous pose behavior. The mobile transition raster assets therefore need no rebake. Tests cover smooth effort onset/settling, delayed tail response, timing consistency at 30/60/144 Hz and actual rig idle/travel articulation without head-anchor displacement. This is animation layering rather than a physical muscle simulation.


## Slightly slower scroll timing

At the owner’s request, scroll travel now has a 150 ms exponential response time. It covers about 63% of a new target change in 150 ms and 95% in 450 ms, then settles exactly. This is a short easing response, not a fixed 150 ms pause. Route shape, long body length, animation and transition timing are unchanged. Travel effort uses the eased movement speed. Reduced motion resolves immediately. Tests verify identical response at 30/60/144 Hz, no overshoot, reverse settling and zero-time/reduced-motion behavior.


## Remove long holds at ordinary Home sections

The Home screenshot exposed zero-velocity waypoint easing applied to ordinary section anchors as well as school badges. Across long gaps it produced an extended near-stationary interval while scrolling. Ordinary anchors now use monotone cubic Hermite interpolation with shared slopes, retaining continuous forward travel through them. School-circle anchors keep zero slopes for the requested point-to-point arrival. The 150 ms response, path geometry, body length and rig animation remain. Tests cover continuous nonzero travel on both sides of the Home anchor, monotonic mixed sections and exact circle arrival.
