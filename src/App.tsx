// @ts-nocheck
import { useState, useEffect, useMemo } from 'react'

const TYPE_STYLES = {
  'G-Code': { codeBg: 'bg-blue-900/40 border-blue-700',    codeText: 'text-blue-300',    badgeBg: 'bg-blue-900/50 border-blue-800',    badgeText: 'text-blue-300',    dot: 'bg-blue-500'    },
  'M-Code': { codeBg: 'bg-purple-900/40 border-purple-700', codeText: 'text-purple-300',  badgeBg: 'bg-purple-900/50 border-purple-800', badgeText: 'text-purple-300',  dot: 'bg-purple-500'  },
  'Alarm':  { codeBg: 'bg-red-900/40 border-red-700',      codeText: 'text-red-300',     badgeBg: 'bg-red-900/50 border-red-800',      badgeText: 'text-red-300',     dot: 'bg-red-500'     },
  'Custom': { codeBg: 'bg-emerald-900/40 border-emerald-700', codeText: 'text-emerald-300', badgeBg: 'bg-emerald-900/50 border-emerald-800', badgeText: 'text-emerald-300', dot: 'bg-emerald-500' },
}

const TYPES = ['G-Code', 'M-Code', 'Alarm', 'Custom']

// ================================================================
// DEFAULT ENTRIES
// ================================================================
const DEFAULT_ENTRIES = [
  // ── G-CODES ──────────────────────────────────────────────────
  {
    id: 'g00', code: 'G00', name: 'Rapid Traverse',
    type: 'G-Code', category: 'Motion',
    description: 'Positions all programmed axes simultaneously at maximum rapid rate. Non-cutting positioning move.',
    syntax: 'G00 X_ Z_ (Y_) (C_)',
    parameters: [
      { name: 'X', description: 'X-axis target position', optional: true },
      { name: 'Z', description: 'Z-axis target position', optional: true },
      { name: 'Y', description: 'Y-axis target (milling operations)', optional: true },
      { name: 'C', description: 'C-axis rotary position', optional: true },
    ],
    example: 'G00 X150.0 Z5.0',
    troubleshooting: [],
    notes: 'Modal. Axes move independently — NOT a straight-line path. Speed controlled by rapid override %.',
    userAdded: false,
  },
  {
    id: 'g01', code: 'G01', name: 'Linear Interpolation',
    type: 'G-Code', category: 'Motion',
    description: 'Straight-line cutting motion at the programmed feed rate.',
    syntax: 'G01 X_ Z_ F_',
    parameters: [
      { name: 'X', description: 'X-axis target position', optional: true },
      { name: 'Z', description: 'Z-axis target position', optional: true },
      { name: 'Y', description: 'Y-axis target (milling)', optional: true },
      { name: 'F', description: 'Feed rate (mm/min or mm/rev)', optional: false },
    ],
    example: 'G01 X50.0 Z-25.0 F0.3',
    troubleshooting: [],
    notes: 'Modal. Feed rate F is also modal — persists until changed.',
    userAdded: false,
  },
  {
    id: 'g02', code: 'G02', name: 'Circular Interpolation CW',
    type: 'G-Code', category: 'Motion',
    description: 'Clockwise circular arc motion at programmed feed rate.',
    syntax: 'G02 X_ Z_ R_ F_   or   G02 X_ Z_ I_ K_ F_',
    parameters: [
      { name: 'X', description: 'Arc endpoint X', optional: false },
      { name: 'Z', description: 'Arc endpoint Z', optional: false },
      { name: 'R', description: 'Arc radius (use instead of I/K)', optional: true },
      { name: 'I', description: 'Arc center offset in X from start point', optional: true },
      { name: 'K', description: 'Arc center offset in Z from start point', optional: true },
      { name: 'F', description: 'Feed rate', optional: false },
    ],
    example: 'G02 X40.0 Z-10.0 R5.0 F0.2',
    troubleshooting: [],
    notes: 'CW viewed from front of machine. Cannot use both R and I/K in same block.',
    userAdded: false,
  },
  {
    id: 'g03', code: 'G03', name: 'Circular Interpolation CCW',
    type: 'G-Code', category: 'Motion',
    description: 'Counter-clockwise circular arc motion at programmed feed rate.',
    syntax: 'G03 X_ Z_ R_ F_   or   G03 X_ Z_ I_ K_ F_',
    parameters: [
      { name: 'X', description: 'Arc endpoint X', optional: false },
      { name: 'Z', description: 'Arc endpoint Z', optional: false },
      { name: 'R', description: 'Arc radius', optional: true },
      { name: 'I', description: 'Arc center offset in X from start', optional: true },
      { name: 'K', description: 'Arc center offset in Z from start', optional: true },
      { name: 'F', description: 'Feed rate', optional: false },
    ],
    example: 'G03 X40.0 Z-10.0 R5.0 F0.2',
    troubleshooting: [],
    notes: 'CCW viewed from front of machine.',
    userAdded: false,
  },
  {
    id: 'g04', code: 'G04', name: 'Dwell',
    type: 'G-Code', category: 'Program Control',
    description: 'Pauses program execution for a specified time. Spindle continues during dwell.',
    syntax: 'G04 P_   or   G04 X_',
    parameters: [
      { name: 'P', description: 'Dwell time in milliseconds (P1000 = 1 sec)', optional: true },
      { name: 'X', description: 'Dwell time in seconds (X1.0 = 1 sec)', optional: true },
    ],
    example: 'G04 P500   ; 0.5 second dwell',
    troubleshooting: [],
    notes: 'Non-modal. Useful after grooving or boring to clean up before retract.',
    userAdded: false,
  },
  {
    id: 'g17', code: 'G17', name: 'XY Plane Selection',
    type: 'G-Code', category: 'Plane Selection',
    description: 'Selects XY plane for circular interpolation and milling canned cycles (face milling).',
    syntax: 'G17',
    parameters: [],
    example: 'G17 G02 X10.0 Y10.0 R5.0 F100',
    troubleshooting: [],
    notes: 'Modal. Required for milling arcs on face of part.',
    userAdded: false,
  },
  {
    id: 'g18', code: 'G18', name: 'ZX Plane Selection',
    type: 'G-Code', category: 'Plane Selection',
    description: 'Selects ZX plane. Standard plane for turning arcs.',
    syntax: 'G18',
    parameters: [],
    example: 'G18 G02 X40.0 Z-10.0 R5.0 F0.2',
    troubleshooting: [],
    notes: 'Modal. Default plane for lathe/turning operations.',
    userAdded: false,
  },
  {
    id: 'g20', code: 'G20', name: 'Inch Input',
    type: 'G-Code', category: 'Units',
    description: 'Sets all positional input to inch units.',
    syntax: 'G20',
    parameters: [],
    example: 'G20\nG01 X1.000 Z-2.000 F0.010',
    troubleshooting: [],
    notes: 'Modal. Must be declared at top of program. Tool offsets must also be set in inch.',
    userAdded: false,
  },
  {
    id: 'g21', code: 'G21', name: 'Metric Input',
    type: 'G-Code', category: 'Units',
    description: 'Sets all positional input to metric (mm) units.',
    syntax: 'G21',
    parameters: [],
    example: 'G21\nG01 X25.4 Z-50.0 F0.3',
    troubleshooting: [],
    notes: 'Modal. Default on most Okuma machines configured for metric.',
    userAdded: false,
  },
  {
    id: 'g28', code: 'G28', name: 'Return to Reference Point',
    type: 'G-Code', category: 'Reference',
    description: 'Returns specified axes to machine reference (home) position through an intermediate point.',
    syntax: 'G28 U0 W0   (or G28 X_ Z_ with intermediate point)',
    parameters: [
      { name: 'X / U', description: 'Intermediate point X (absolute / incremental)', optional: true },
      { name: 'Z / W', description: 'Intermediate point Z (absolute / incremental)', optional: true },
    ],
    example: 'G28 U0 W0   ; return home via current position',
    troubleshooting: [],
    notes: 'G28 U0 W0 is safest — avoids unintended intermediate move.',
    userAdded: false,
  },
  {
    id: 'g32', code: 'G32', name: 'Thread Cutting (Single Pass)',
    type: 'G-Code', category: 'Threading',
    description: 'Single-pass thread cutting. Each pass must be programmed manually at decreasing depths.',
    syntax: 'G32 Z_ F_',
    parameters: [
      { name: 'Z', description: 'Thread end point', optional: false },
      { name: 'X', description: 'X endpoint for tapered thread', optional: true },
      { name: 'F', description: 'Thread pitch (lead) in mm/rev', optional: false },
    ],
    example: 'G32 Z-25.0 F1.5',
    troubleshooting: [],
    notes: 'Consider G76 canned cycle for easier multi-pass threading.',
    userAdded: false,
  },
  {
    id: 'g40', code: 'G40', name: 'Tool Nose Radius Comp Cancel',
    type: 'G-Code', category: 'Compensation',
    description: 'Cancels active tool nose radius compensation (G41 or G42).',
    syntax: 'G40',
    parameters: [],
    example: 'G40 G00 X200.0 Z100.0',
    troubleshooting: [],
    notes: 'Cancel at a safe clearance position. Always cancel before tool change.',
    userAdded: false,
  },
  {
    id: 'g41', code: 'G41', name: 'Tool Nose Radius Comp Left',
    type: 'G-Code', category: 'Compensation',
    description: 'Compensates tool path to the LEFT of programmed path direction.',
    syntax: 'G41 G01 X_ Z_ F_',
    parameters: [],
    example: 'G41 G01 X30.0 Z0 F0.2',
    troubleshooting: [],
    notes: 'Tool nose radius (R) and tip direction must be set in tool offset table. Cancel with G40.',
    userAdded: false,
  },
  {
    id: 'g42', code: 'G42', name: 'Tool Nose Radius Comp Right',
    type: 'G-Code', category: 'Compensation',
    description: 'Compensates tool path to the RIGHT of programmed path. Standard for OD turning.',
    syntax: 'G42 G01 X_ Z_ F_',
    parameters: [],
    example: 'G42 G01 X30.0 Z0 F0.2',
    troubleshooting: [],
    notes: 'Most common for right-hand OD turning tools. Cancel with G40.',
    userAdded: false,
  },
  {
    id: 'g50', code: 'G50', name: 'Spindle Speed Limit / Coord Set',
    type: 'G-Code', category: 'Spindle',
    description: 'Sets maximum spindle RPM limit (used with G96 CSS), OR sets workpiece coordinate system origin.',
    syntax: 'G50 S_   or   G50 X_ Z_',
    parameters: [
      { name: 'S', description: 'Maximum spindle RPM limit', optional: true },
      { name: 'X / Z', description: 'Set current tool tip position as coordinate origin', optional: true },
    ],
    example: 'G50 S3000   ; limit spindle to 3000 RPM max',
    troubleshooting: [],
    notes: 'MUST use G50 S_ with G96 (CSS) to prevent spindle overspeed near part center.',
    userAdded: false,
  },
  {
    id: 'g54', code: 'G54–G59', name: 'Work Coordinate Systems',
    type: 'G-Code', category: 'Coordinate',
    description: 'Selects one of 6 work offset coordinate systems (G54=1 through G59=6).',
    syntax: 'G54   (or G55, G56, G57, G58, G59)',
    parameters: [],
    example: 'G54 G00 X0 Z5.0',
    troubleshooting: [],
    notes: 'Work offsets stored in offset table. G54 is standard for primary setup on main spindle.',
    userAdded: false,
  },
  {
    id: 'g70', code: 'G70', name: 'Finishing Cycle',
    type: 'G-Code', category: 'Canned Cycle',
    description: 'Runs finishing pass along contour defined between sequence numbers P and Q. Used after G71/G72/G73.',
    syntax: 'G70 P_ Q_',
    parameters: [
      { name: 'P', description: 'Sequence number of first contour block', optional: false },
      { name: 'Q', description: 'Sequence number of last contour block', optional: false },
    ],
    example: 'G70 P100 Q200',
    troubleshooting: [],
    notes: 'F and S values in the P-Q contour blocks are used for finishing speed/feed.',
    userAdded: false,
  },
  {
    id: 'g71', code: 'G71', name: 'Rough Turning Cycle (OD/ID)',
    type: 'G-Code', category: 'Canned Cycle',
    description: 'Automatic roughing — removes stock in passes parallel to Z axis.',
    syntax: 'G71 U_ R_\nG71 P_ Q_ U_ W_ F_',
    parameters: [
      { name: 'U (line 1)', description: 'Depth of cut per pass (radius value)', optional: false },
      { name: 'R', description: 'Retract amount between passes', optional: false },
      { name: 'P', description: 'First block sequence number of contour', optional: false },
      { name: 'Q', description: 'Last block sequence number of contour', optional: false },
      { name: 'U (line 2)', description: 'Finish allowance in X (diameter value)', optional: false },
      { name: 'W', description: 'Finish allowance in Z', optional: false },
      { name: 'F', description: 'Roughing feed rate', optional: false },
    ],
    example: 'G71 U2.0 R0.5\nG71 P100 Q200 U0.4 W0.1 F0.3',
    troubleshooting: [],
    notes: 'Follow with G70 for finishing. Contour profile between P-Q must not have X reversals.',
    userAdded: false,
  },
  {
    id: 'g72', code: 'G72', name: 'Rough Facing Cycle',
    type: 'G-Code', category: 'Canned Cycle',
    description: 'Automatic roughing — removes stock in passes parallel to X axis (facing direction).',
    syntax: 'G72 W_ R_\nG72 P_ Q_ U_ W_ F_',
    parameters: [
      { name: 'W (line 1)', description: 'Depth of cut per pass (Z direction)', optional: false },
      { name: 'R', description: 'Retract amount', optional: false },
      { name: 'P', description: 'First contour block sequence number', optional: false },
      { name: 'Q', description: 'Last contour block sequence number', optional: false },
      { name: 'U', description: 'Finish allowance in X', optional: false },
      { name: 'W (line 2)', description: 'Finish allowance in Z', optional: false },
      { name: 'F', description: 'Roughing feed rate', optional: false },
    ],
    example: 'G72 W1.5 R0.5\nG72 P100 Q200 U0.2 W0.1 F0.25',
    troubleshooting: [],
    notes: 'Cuts parallel to X axis. Follow with G70. Profile must not have Z reversals.',
    userAdded: false,
  },
  {
    id: 'g76', code: 'G76', name: 'Thread Cutting Cycle',
    type: 'G-Code', category: 'Threading',
    description: 'Automatic multi-pass threading. Handles all depth passes, infeed angle, and runout automatically.',
    syntax: 'G76 P_ Q_ R_\nG76 X_ Z_ R_ P_ Q_ F_',
    parameters: [
      { name: 'P (line 1)', description: 'Finish passes + runout + angle — format: mrraaaa', optional: false },
      { name: 'Q (line 1)', description: 'Minimum cut depth per pass (no decimal, microns)', optional: false },
      { name: 'R (line 1)', description: 'Finish allowance', optional: false },
      { name: 'X', description: 'Thread minor diameter (root of thread)', optional: false },
      { name: 'Z', description: 'Thread end Z position', optional: false },
      { name: 'R (line 2)', description: 'Thread taper — 0 for straight thread', optional: false },
      { name: 'P (line 2)', description: 'Thread height, radius, no decimal (microns)', optional: false },
      { name: 'Q (line 2)', description: 'First pass cut depth, radius, no decimal (microns)', optional: false },
      { name: 'F', description: 'Thread pitch / lead in mm', optional: false },
    ],
    example: 'G76 P010060 Q100 R0.05\nG76 X27.4 Z-28.0 R0 P1300 Q400 F2.0',
    troubleshooting: [],
    notes: 'P(line1) format: 01=1 finish pass, 00=no runout, 60=60° angle. Most reliable threading method.',
    userAdded: false,
  },
  {
    id: 'g80', code: 'G80', name: 'Canned Cycle Cancel',
    type: 'G-Code', category: 'Canned Cycle',
    description: 'Cancels any active milling/drilling canned cycle (G81, G83, G84, etc.).',
    syntax: 'G80',
    parameters: [],
    example: 'G80 G00 Z50.0',
    troubleshooting: [],
    notes: 'Must call G80 before returning to turning operations after any milling canned cycle.',
    userAdded: false,
  },
  {
    id: 'g83', code: 'G83', name: 'Peck Drilling Cycle',
    type: 'G-Code', category: 'Canned Cycle',
    description: 'Drilling cycle with full retract to R-plane between pecks for chip clearance.',
    syntax: 'G83 Z_ R_ Q_ F_',
    parameters: [
      { name: 'Z', description: 'Hole bottom depth', optional: false },
      { name: 'R', description: 'R-plane clearance height', optional: false },
      { name: 'Q', description: 'Peck increment per pass', optional: false },
      { name: 'F', description: 'Drill feed rate', optional: false },
    ],
    example: 'G83 Z-30.0 R2.0 Q5.0 F0.08',
    troubleshooting: [],
    notes: 'Full retract between pecks. Best for deep holes (L/D > 3). Cancel with G80.',
    userAdded: false,
  },
  {
    id: 'g84', code: 'G84', name: 'Rigid Tapping Cycle',
    type: 'G-Code', category: 'Canned Cycle',
    description: 'Rigid tapping — spindle synchronized with feed. Spindle reverses at depth for retract.',
    syntax: 'G84 Z_ R_ F_',
    parameters: [
      { name: 'Z', description: 'Tap depth', optional: false },
      { name: 'R', description: 'R-plane clearance height', optional: false },
      { name: 'F', description: 'Feed rate = Pitch × RPM (in G94 mm/min mode)', optional: false },
    ],
    example: 'G94 G97 S500 M03\nG84 Z-20.0 R2.0 F750   ; M6x1.5: 1.5 × 500 = 750 mm/min',
    troubleshooting: [],
    notes: 'Feed rate MUST equal pitch × RPM. Verify G94 (mm/min) mode is active. Rigid tapping requires parameter enable.',
    userAdded: false,
  },
  {
    id: 'g90', code: 'G90', name: 'Absolute Programming',
    type: 'G-Code', category: 'Coordinate Mode',
    description: 'All axis coordinates are absolute distances from work zero.',
    syntax: 'G90',
    parameters: [],
    example: 'G90 G00 X100.0 Z50.0',
    troubleshooting: [],
    notes: 'Modal. Standard for most programs. Verify mode if unexpected axis motion occurs.',
    userAdded: false,
  },
  {
    id: 'g91', code: 'G91', name: 'Incremental Programming',
    type: 'G-Code', category: 'Coordinate Mode',
    description: 'All axis coordinates are incremental distances from current position.',
    syntax: 'G91',
    parameters: [],
    example: 'G91 G01 Z-10.0 F0.2   ; move 10mm in -Z from current',
    troubleshooting: [],
    notes: 'Modal. Accidentally leaving G91 active causes cascading position errors. Always verify mode at start.',
    userAdded: false,
  },
  {
    id: 'g94', code: 'G94', name: 'Feed per Minute',
    type: 'G-Code', category: 'Feed Mode',
    description: 'Feed rate expressed in mm/min. Standard for milling operations.',
    syntax: 'G94',
    parameters: [],
    example: 'G94 G01 X50.0 F200   ; 200 mm/min',
    troubleshooting: [],
    notes: 'Modal. Required for milling canned cycles (G83, G84).',
    userAdded: false,
  },
  {
    id: 'g95', code: 'G95', name: 'Feed per Revolution',
    type: 'G-Code', category: 'Feed Mode',
    description: 'Feed rate in mm/rev. Standard for turning — feed stays consistent across speed changes.',
    syntax: 'G95',
    parameters: [],
    example: 'G95 G01 Z-50.0 F0.25   ; 0.25 mm/rev',
    troubleshooting: [],
    notes: 'Modal. Default feed mode for turning on Okuma.',
    userAdded: false,
  },
  {
    id: 'g96', code: 'G96', name: 'Constant Surface Speed (CSS)',
    type: 'G-Code', category: 'Spindle',
    description: 'Automatically adjusts RPM to maintain constant surface speed as X diameter changes.',
    syntax: 'G96 S_',
    parameters: [
      { name: 'S', description: 'Desired surface speed in m/min', optional: false },
    ],
    example: 'G50 S3000\nG96 S220 M03',
    troubleshooting: [],
    notes: 'ALWAYS pair with G50 S_ max RPM. Without it, RPM increases to dangerous speed near center.',
    userAdded: false,
  },
  {
    id: 'g97', code: 'G97', name: 'Constant RPM',
    type: 'G-Code', category: 'Spindle',
    description: 'Fixed spindle RPM regardless of diameter. Used for milling, drilling, tapping, threading.',
    syntax: 'G97 S_',
    parameters: [
      { name: 'S', description: 'Spindle speed in RPM', optional: false },
    ],
    example: 'G97 S1500 M03',
    troubleshooting: [],
    notes: 'Modal. Cancels G96. Required for all milling and canned cycle operations.',
    userAdded: false,
  },

  // ── M-CODES ──────────────────────────────────────────────────
  {
    id: 'm00', code: 'M00', name: 'Program Stop',
    type: 'M-Code', category: 'Program Control',
    description: 'Unconditional stop. Spindle, feed, coolant stop. Press Cycle Start to resume.',
    syntax: 'M00',
    parameters: [],
    example: 'M00   ; inspect part here',
    troubleshooting: [],
    notes: 'All modal states preserved on resume. Used for in-process inspection.',
    userAdded: false,
  },
  {
    id: 'm01', code: 'M01', name: 'Optional Stop',
    type: 'M-Code', category: 'Program Control',
    description: 'Conditional stop — only halts when the Optional Stop switch on the operator panel is ON.',
    syntax: 'M01',
    parameters: [],
    example: 'M01',
    troubleshooting: [],
    notes: 'Toggle switch ON for setup/inspection, OFF for production runs. Leave M01 in program permanently.',
    userAdded: false,
  },
  {
    id: 'm03', code: 'M03', name: 'Main Spindle CW',
    type: 'M-Code', category: 'Spindle',
    description: 'Starts main spindle clockwise (viewed from spindle face). Standard for right-hand turning tools.',
    syntax: 'G97 S_ M03',
    parameters: [
      { name: 'S', description: 'Spindle speed (RPM or m/min per G96/G97)', optional: false },
    ],
    example: 'G97 S1200 M03',
    troubleshooting: [
      'Check spindle drive for fault codes on drive display',
      'Verify spindle enable signal is present at drive',
      'Confirm chuck clamp signal is satisfied (interlock)',
      'Check door interlock switches are closed',
      'Verify spindle speed feedback encoder/resolver connection',
    ],
    notes: 'Spindle will not start if chuck clamp confirm or door interlock is not satisfied.',
    userAdded: false,
  },
  {
    id: 'm04', code: 'M04', name: 'Main Spindle CCW',
    type: 'M-Code', category: 'Spindle',
    description: 'Starts main spindle counter-clockwise. Used for left-hand tools or specific operations.',
    syntax: 'G97 S_ M04',
    parameters: [
      { name: 'S', description: 'Spindle speed', optional: false },
    ],
    example: 'G97 S800 M04',
    troubleshooting: [],
    notes: 'Less common than M03. Verify tool and setup orientation before use.',
    userAdded: false,
  },
  {
    id: 'm05', code: 'M05', name: 'Main Spindle Stop',
    type: 'M-Code', category: 'Spindle',
    description: 'Stops main spindle rotation.',
    syntax: 'M05',
    parameters: [],
    example: 'M05',
    troubleshooting: [],
    notes: 'Does not brake instantly on all configurations. Wait for full stop before manual operations.',
    userAdded: false,
  },
  {
    id: 'm06', code: 'M06', name: 'Tool Change',
    type: 'M-Code', category: 'ATC',
    description: 'Initiates automatic tool change. Machine moves to change position, turret indexes to called tool.',
    syntax: 'T__ M06',
    parameters: [
      { name: 'T', description: 'Tool number + offset number (e.g. T0303)', optional: false },
    ],
    example: 'T0303 M06   ; load tool 3, use offset 3',
    troubleshooting: [
      'Verify tool is properly seated and clamped in holder',
      'Check ATC door open/close sensors are signaling correctly',
      'Confirm turret index sensor triggers at each station',
      'Check hydraulic pressure for turret clamp mechanism',
      'Inspect for physical obstruction in ATC travel path',
      'Check for chips or coolant debris on turret coupling face',
      'Confirm T-word was programmed before M06 in the block',
      'Use PLC diagnostic screen to identify which step of ATC sequence faulted',
    ],
    notes: 'Okuma T-word format: first 2 digits = tool station, last 2 digits = offset number.',
    userAdded: false,
  },
  {
    id: 'm08', code: 'M08', name: 'Flood Coolant On',
    type: 'M-Code', category: 'Coolant',
    description: 'Turns on flood coolant.',
    syntax: 'M08',
    parameters: [],
    example: 'G01 Z-50.0 F0.3 M08',
    troubleshooting: [
      'Check coolant tank level — refill if low',
      'Verify coolant pump motor is running',
      'Check coolant solenoid valve operation',
      'Inspect coolant nozzle for blockage or misdirection',
      'Check coolant pump output pressure',
    ],
    notes: 'Can be issued in same block as motion. Persists until M09.',
    userAdded: false,
  },
  {
    id: 'm09', code: 'M09', name: 'Coolant Off',
    type: 'M-Code', category: 'Coolant',
    description: 'Turns off all coolant (flood and mist).',
    syntax: 'M09',
    parameters: [],
    example: 'G00 X200.0 M09',
    troubleshooting: [],
    notes: 'Good practice to cancel coolant before tool change and at program end.',
    userAdded: false,
  },
  {
    id: 'm10', code: 'M10', name: 'Main Chuck Clamp',
    type: 'M-Code', category: 'Chuck / Fixture',
    description: 'Clamps main spindle hydraulic chuck.',
    syntax: 'M10',
    parameters: [],
    example: 'M10',
    troubleshooting: [
      'Check hydraulic unit pressure gauge — must be at set pressure',
      'Verify chuck clamp confirm sensor is outputting signal',
      'Inspect rotary union for hydraulic oil leaks (common failure point)',
      'Check chuck hydraulic cylinder for internal bypass',
      'Verify hydraulic solenoid valve operation',
    ],
    notes: 'Clamp confirm signal must be present before spindle start interlock is satisfied.',
    userAdded: false,
  },
  {
    id: 'm11', code: 'M11', name: 'Main Chuck Unclamp',
    type: 'M-Code', category: 'Chuck / Fixture',
    description: 'Unclamps main spindle hydraulic chuck.',
    syntax: 'M11',
    parameters: [],
    example: 'M11',
    troubleshooting: [
      'Confirm spindle is fully stopped before unclamping',
      'Check hydraulic pressure is adequate',
      'Verify unclamp confirm sensor signal',
      'Check for PLC interlock preventing unclamp (spindle not stopped)',
    ],
    notes: 'Spindle must be fully stopped before M11 is allowed.',
    userAdded: false,
  },
  {
    id: 'm19', code: 'M19', name: 'Spindle Orient',
    type: 'M-Code', category: 'Spindle',
    description: 'Orients main spindle to a defined angular position for tool change or part transfer.',
    syntax: 'M19   or   M19 P_ (specific angle)',
    parameters: [
      { name: 'P', description: 'Specific orient angle in degrees (if supported by config)', optional: true },
    ],
    example: 'M19',
    troubleshooting: [
      'Check spindle encoder feedback signal integrity — check cable/connector',
      'Verify orient position parameter is configured correctly',
      'Check spindle drive for orient fault code on drive display',
      'Inspect encoder coupling for slippage — common cause of orient error',
      'Verify orient P-gain parameter is set correctly in drive',
      'Confirm orient completion signal returns to PLC before timeout',
    ],
    notes: 'Orient must complete and confirm before ATC or bar transfer sequence can continue.',
    userAdded: false,
  },
  {
    id: 'm30', code: 'M30', name: 'Program End & Rewind',
    type: 'M-Code', category: 'Program Control',
    description: 'Ends program, stops spindle and coolant, rewinds program pointer to beginning.',
    syntax: 'M30',
    parameters: [],
    example: 'M30',
    troubleshooting: [],
    notes: 'Standard final code for all programs. Preferred over M02.',
    userAdded: false,
  },
  {
    id: 'm38', code: 'M38', name: 'ATC Door Open',
    type: 'M-Code', category: 'ATC',
    description: 'Commands ATC door/guard to open.',
    syntax: 'M38',
    parameters: [],
    example: 'M38',
    troubleshooting: [
      'Check ATC door open confirm sensor signal',
      'Verify pneumatic or hydraulic supply to door actuator',
      'Inspect door mechanism for obstruction or binding',
      'Check door solenoid valve for proper operation',
    ],
    notes: 'Normally handled automatically within tool change sequence. Used manually for ATC maintenance.',
    userAdded: false,
  },
  {
    id: 'm39', code: 'M39', name: 'ATC Door Close',
    type: 'M-Code', category: 'ATC',
    description: 'Commands ATC door/guard to close.',
    syntax: 'M39',
    parameters: [],
    example: 'M39',
    troubleshooting: [
      'Check door close confirm sensor signal',
      'Verify no obstruction in door path',
      'Check actuator return mechanism',
    ],
    notes: 'Door close confirmation required before cycle continues.',
    userAdded: false,
  },
  {
    id: 'm98', code: 'M98', name: 'Subprogram Call',
    type: 'M-Code', category: 'Program Control',
    description: 'Calls a subprogram. Execution transfers to subprogram and returns when M99 encountered.',
    syntax: 'M98 P_ (L_)',
    parameters: [
      { name: 'P', description: 'Subprogram number to call', optional: false },
      { name: 'L', description: 'Repeat count (default = 1)', optional: true },
    ],
    example: 'M98 P1000 L3   ; call O1000 three times',
    troubleshooting: [],
    notes: 'Subprograms nest up to 4 levels. Subprogram must end with M99.',
    userAdded: false,
  },
  {
    id: 'm99', code: 'M99', name: 'Subprogram Return',
    type: 'M-Code', category: 'Program Control',
    description: 'Returns execution from subprogram to calling program. In main program, loops back to start.',
    syntax: 'M99',
    parameters: [],
    example: 'M99',
    troubleshooting: [],
    notes: 'Must be last code in every subprogram. In main program context, M99 causes an infinite loop.',
    userAdded: false,
  },

  // ── ALARMS ───────────────────────────────────────────────────
  {
    id: 'alarm-estop', code: 'E-STOP', name: 'Emergency Stop Active',
    type: 'Alarm', category: 'Safety',
    description: 'E-stop circuit triggered. All motion, spindle, and coolant stopped immediately.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Locate and physically release ALL E-stop buttons (operator panel, pendant, door switches)',
      'Check all safety door interlocks are fully closed and latched',
      'Inspect for external E-stop devices (foot switch, remote station)',
      'Verify E-stop relay in electrical cabinet has reset — may require manual reset button',
      'Check PLC I/O diagnostic screen for E-stop input channel status',
      'Press Reset on operator panel after all sources are cleared',
      'Power cycle the control if E-stop alarm persists after all buttons released',
    ],
    notes: 'Cannot clear with Reset alone — physical cause must be resolved first. Document what triggered the E-stop.',
    userAdded: false,
  },
  {
    id: 'alarm-overtravel', code: 'OVERTRAVEL', name: 'Axis Overtravel',
    type: 'Alarm', category: 'Axis',
    description: 'Axis has exceeded its travel limit — hardware limit switch or software limit triggered.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Identify which axis triggered overtravel from alarm message',
      'Hardware OT: hold OT release key and jog axis in the OPPOSITE direction to clear limit switch',
      'Software OT: check work offset and tool length — incorrect part zero is common cause',
      'Verify limit switch is not damaged, stuck, or packed with chips',
      'Check software travel limit parameters for correct values',
      'Review program — rapid to incorrect position is a frequent cause',
      'Ensure fixture and tooling fit within machine travel envelope before running',
    ],
    notes: 'Hardware OT requires holding the override key while jogging away. Release key after clearing limit.',
    userAdded: false,
  },
  {
    id: 'alarm-servo', code: 'SERVO ALARM', name: 'Servo Drive Fault',
    type: 'Alarm', category: 'Servo',
    description: 'Servo drive has detected a fault condition. Axis motion stopped.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Record the specific fault code on servo drive display/LEDs before doing anything',
      'Check servo drive status LEDs — red LED indicates active fault',
      'Verify servo drive DC bus voltage is within specification',
      'Inspect encoder cable for damage, loose connector, or coolant contamination',
      'Feel servo motor for excessive heat — allow 30 min cool down if hot',
      'Check for mechanical binding on affected axis by pushing by hand (power off)',
      'Try power cycle — transient faults (momentary overcurrent, thermal) may clear',
      'If fault is persistent, contact Okuma service with the specific drive fault code',
    ],
    notes: 'Always record servo fault code before power cycling — it clears on restart.',
    userAdded: false,
  },
  {
    id: 'alarm-spindle', code: 'SPINDLE ALARM', name: 'Spindle Drive Fault',
    type: 'Alarm', category: 'Spindle',
    description: 'Spindle inverter drive has detected a fault. Spindle stopped.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Check spindle drive display for specific fault code',
      'Check spindle motor temperature — allow 20-30 min cool down for thermal faults',
      'Verify spindle drive cooling fan is spinning freely',
      'Check spindle drive DC bus voltage and incoming power quality',
      'Inspect spindle encoder or resolver cable connections',
      'Check for physical spindle obstruction (large chip, crash damage)',
      'Review cutting conditions — overload from excessive cut is most common cause',
      'Verify spindle drive parameter settings match motor nameplate data',
    ],
    notes: 'Spindle overload is most frequent cause — review feeds/speeds and check tool wear.',
    userAdded: false,
  },
  {
    id: 'alarm-atc', code: 'ATC ALARM', name: 'ATC Tool Change Fault',
    type: 'Alarm', category: 'ATC',
    description: 'Automatic Tool Changer sequence faulted. Tool change did not complete.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'DO NOT force the ATC manually — risk of dropping tool or damaging mechanism',
      'Check alarm message for which ATC sequence step failed',
      'Check ATC door open sensor and close sensor signals in PLC diagnostics',
      'Verify turret index sensor triggers at each turret position',
      'Check turret hydraulic clamp pressure and clamp confirm sensor signal',
      'Inspect for crashed or damaged tool holder in the turret',
      'Check for chips or debris packed into turret coupling face — clean thoroughly',
      'Use MDI or Maintenance mode to manually step through ATC sequence if available',
      'Trace PLC ladder from the faulted step to find which I/O is preventing advance',
    ],
    notes: 'Trace the PLC sequence step by step — each ATC step requires an input confirmation before advancing.',
    userAdded: false,
  },
  {
    id: 'alarm-chuck-pressure', code: 'CHUCK PRESSURE', name: 'Chuck Hydraulic Pressure Low',
    type: 'Alarm', category: 'Chuck / Fixture',
    description: 'Hydraulic pressure to chuck has dropped below minimum safe threshold.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Check hydraulic unit pressure gauge — verify it is at set pressure',
      'Check hydraulic fluid level in reservoir — refill if low (most common cause)',
      'Listen and feel for hydraulic pump operation (motor running, pump noise)',
      'Inspect rotary union for hydraulic oil leaks — seal wear is a common failure',
      'Check chuck hydraulic cylinder for internal bypass or leakage',
      'Verify pressure switch or transducer setpoint and calibration',
      'Check pressure relief valve — worn valve may be bypassing at lower pressure',
      'Inspect all hydraulic line fittings for external leaks',
    ],
    notes: 'Critical safety interlock — spindle WILL NOT start without chuck pressure confirmed. Never bypass.',
    userAdded: false,
  },
  {
    id: 'alarm-lube', code: 'LUBE ALARM', name: 'Lubrication System Fault',
    type: 'Alarm', category: 'Lubrication',
    description: 'Lubrication system failed to confirm oil delivery within the required time interval.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Check lube oil reservoir level — most common cause by far',
      'Verify lube pump motor is running (listen for pump cycling sound)',
      'Check lube pump output pressure with gauge at pump outlet',
      'Manually actuate lube pump and observe oil flow at distribution block',
      'Check lube confirmation pressure switch — may need cleaning or replacement',
      'Inspect individual lube lines for kinks, cracks, or blockage',
      'Check Bijur or equivalent metering units for clogging',
      'Review lube cycle timer parameter — may need adjustment',
    ],
    notes: 'DO NOT run machine with active lube alarm. Guideway and ballscrew damage occurs rapidly without oil.',
    userAdded: false,
  },
  {
    id: 'alarm-thermal', code: 'THERMAL ALARM', name: 'Motor / Drive Overtemperature',
    type: 'Alarm', category: 'Thermal',
    description: 'A motor or drive has exceeded its thermal protection limit.',
    syntax: '',
    parameters: [],
    example: '',
    troubleshooting: [
      'Allow machine to cool — minimum 30 minutes before attempting reset',
      'Identify which component triggered thermal alarm from alarm message',
      'Check cooling fan on affected drive — replace fan if not spinning',
      'Inspect electrical cabinet air filter — clean or replace if blocked with dust',
      'Check cabinet air conditioner operation (if equipped)',
      'Check ambient shop temperature — high temps reduce drive cooling capacity',
      'Review program duty cycle — continuous heavy cuts can cause thermal faults',
      'Check motor load — mechanical binding increases current draw and heat',
    ],
    notes: 'Repeated thermal alarms = systemic problem. Find root cause — do not keep resetting.',
    userAdded: false,
  },
]

// ================================================================
// UTILITIES
// ================================================================
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

// ================================================================
// ENTRY DETAIL
// ================================================================
function EntryDetail({ entry, onEdit, onDelete }) {
  const style = TYPE_STYLES[entry.type] || TYPE_STYLES['Custom']
  const [copied, setCopied] = useState(false)

  const copyExample = () => {
    if (entry.example) {
      navigator.clipboard.writeText(entry.example).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">

      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-700">
        <div className="flex items-start justify-between gap-4">

          <div className="flex-1">
            {/* Type + Category badges */}
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${style.badgeBg} ${style.badgeText}`}>
                {entry.type}
              </span>
              <span className="bg-gray-700 text-gray-300 text-xs font-medium px-2.5 py-0.5 rounded-full border border-gray-600">
                {entry.category}
              </span>
            </div>

            {/* Code + Name */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className={`font-mono font-black text-3xl px-3 py-1 rounded-lg border ${style.codeBg} ${style.codeText}`}>
                {entry.code}
              </span>
              <h2 className="text-xl font-bold text-white">{entry.name}</h2>
            </div>

            {/* Description */}
            <p className="text-gray-400 mt-3 text-sm leading-relaxed">{entry.description}</p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 flex-shrink-0 mt-1">
            <button
              onClick={() => onEdit(entry)}
              className="text-gray-500 hover:text-blue-400 transition-colors text-sm"
              title="Edit entry"
            >
              ✏️ Edit
            </button>
            {entry.userAdded && (
              <button
                onClick={() => onDelete(entry.id)}
                className="text-gray-500 hover:text-red-400 transition-colors text-sm"
                title="Delete entry"
              >
                🗑 Delete
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-5 space-y-6">

        {/* Syntax */}
        {entry.syntax && (
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Syntax</p>
            <pre className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 font-mono text-sm text-green-400 overflow-x-auto whitespace-pre-wrap">
              {entry.syntax}
            </pre>
          </div>
        )}

        {/* Parameters */}
        {entry.parameters && entry.parameters.length > 0 && (
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">
              Parameters
            </p>
            <div className="overflow-x-auto rounded-lg border border-gray-700">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-700/50 border-b border-gray-700">
                    <th className="text-left py-2 px-4 text-gray-400 font-medium w-28">Param</th>
                    <th className="text-left py-2 px-4 text-gray-400 font-medium">Description</th>
                    <th className="text-left py-2 px-4 text-gray-400 font-medium w-24">Required</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.parameters.map((p, i) => (
                    <tr key={i} className="border-b border-gray-800 last:border-0 hover:bg-gray-700/30 transition-colors">
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-bold text-xs bg-gray-700 text-gray-200 px-2 py-0.5 rounded">
                          {p.name}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-gray-300">{p.description}</td>
                      <td className="py-2.5 px-4">
                        {p.optional
                          ? <span className="text-gray-500 text-xs">Optional</span>
                          : <span className="text-orange-400 text-xs font-semibold">Required</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Example */}
        {entry.example && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Example</p>
              <button
                onClick={copyExample}
                className="text-xs text-gray-500 hover:text-white transition-colors flex items-center gap-1"
              >
                {copied ? '✓ Copied' : '⧉ Copy'}
              </button>
            </div>
            <pre className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 font-mono text-sm text-yellow-300 overflow-x-auto whitespace-pre-wrap">
              {entry.example}
            </pre>
          </div>
        )}

        {/* Troubleshooting */}
        {entry.troubleshooting && entry.troubleshooting.length > 0 && (
          <div>
            <p className="text-xs text-orange-500 uppercase tracking-wider font-semibold mb-3">
              🔧 Troubleshooting Steps
            </p>
            <ol className="space-y-2">
              {entry.troubleshooting.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm text-gray-300">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-900/50 border border-orange-800 text-orange-300 rounded-full flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Notes */}
        {entry.notes && (
          <div className="bg-yellow-900/10 border border-yellow-900/30 rounded-lg px-4 py-3">
            <p className="text-xs text-yellow-600 uppercase tracking-wider font-semibold mb-1">⚠ Notes</p>
            <p className="text-sm text-gray-300 leading-relaxed">{entry.notes}</p>
          </div>
        )}

      </div>
    </div>
  )
}

// ================================================================
// ENTRY LIST ITEM
// ================================================================
function EntryListItem({ entry, isSelected, onClick }) {
  const style = TYPE_STYLES[entry.type] || TYPE_STYLES['Custom']
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150 ${
        isSelected
          ? 'bg-gray-700 text-white shadow-lg'
          : 'text-gray-300 hover:bg-gray-700/60 hover:text-white'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${style.dot}`} />
        <span className="font-mono font-bold text-sm">{entry.code}</span>
        <span className={`text-xs truncate ${isSelected ? 'text-gray-300' : 'text-gray-500'}`}>
          {entry.name}
        </span>
      </div>
      <div className={`text-xs mt-0.5 pl-4 ${isSelected ? 'text-gray-400' : 'text-gray-600'}`}>
        {entry.category}
      </div>
    </button>
  )
}

// ================================================================
// ENTRY FORM MODAL
// ================================================================
const EMPTY_PARAM = () => ({ name: '', description: '', optional: false })

function EntryFormModal({ onClose, onSave, existingCategories, initialData = null }) {
  const isEdit = initialData !== null

  const [form, setForm] = useState(
    initialData
      ? {
          code:            initialData.code            || '',
          name:            initialData.name            || '',
          type:            initialData.type            || 'G-Code',
          category:        initialData.category        || '',
          description:     initialData.description     || '',
          syntax:          initialData.syntax          || '',
          parameters:      initialData.parameters?.length  ? initialData.parameters.map(p => ({ ...p })) : [],
          example:         initialData.example         || '',
          troubleshooting: initialData.troubleshooting?.length ? [...initialData.troubleshooting] : [],
          notes:           initialData.notes           || '',
        }
      : {
          code: '', name: '', type: 'G-Code', category: '',
          description: '', syntax: '', parameters: [],
          example: '', troubleshooting: [], notes: '',
        }
  )

  const [errors, setErrors] = useState({})

  const set = (field, value) => {
    setForm(p => ({ ...p, [field]: value }))
    if (errors[field]) setErrors(p => ({ ...p, [field]: undefined }))
  }

  const setParam    = (i, field, value) => setForm(p => { const parameters = [...p.parameters]; parameters[i] = { ...parameters[i], [field]: value }; return { ...p, parameters } })
  const addParam    = () => setForm(p => ({ ...p, parameters: [...p.parameters, EMPTY_PARAM()] }))
  const removeParam = (i) => setForm(p => ({ ...p, parameters: p.parameters.filter((_, idx) => idx !== i) }))

  const setStep    = (i, value) => setForm(p => { const troubleshooting = [...p.troubleshooting]; troubleshooting[i] = value; return { ...p, troubleshooting } })
  const addStep    = () => setForm(p => ({ ...p, troubleshooting: [...p.troubleshooting, ''] }))
  const removeStep = (i) => setForm(p => ({ ...p, troubleshooting: p.troubleshooting.filter((_, idx) => idx !== i) }))

  const validate = () => {
    const e = {}
    if (!form.code.trim())     e.code = 'Code is required'
    if (!form.name.trim())     e.name = 'Name is required'
    if (!form.category.trim()) e.category = 'Category is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => { if (validate()) onSave(form) }

  const inputCls      = 'w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm transition-colors'
  const smallInputCls = 'w-full bg-gray-700 border border-gray-600 rounded-lg px-2 py-1.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-xs transition-colors'

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl">

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <h2 className="text-lg font-bold text-white">
            {isEdit ? '✏️ Edit Entry' : '+ Add New Entry'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-700 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Basic Info */}
          <section>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-3">Basic Information</p>
            <div className="grid grid-cols-2 gap-3">

              <div>
                <label className="block text-sm text-gray-300 mb-1">Code <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={form.code}
                  onChange={e => set('code', e.target.value)}
                  placeholder="G00, M06, ATC ALARM..."
                  className={`${inputCls} font-mono`}
                />
                {errors.code && <p className="text-red-400 text-xs mt-1">{errors.code}</p>}
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Type <span className="text-red-400">*</span></label>
                <select
                  value={form.type}
                  onChange={e => set('type', e.target.value)}
                  className={inputCls}
                >
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm text-gray-300 mb-1">Name <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                  placeholder="e.g. Rapid Traverse"
                  className={inputCls}
                />
                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
              </div>

              <div className="col-span-2">
                <label className="block text-sm text-gray-300 mb-1">Category <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={form.category}
                  onChange={e => set('category', e.target.value)}
                  placeholder="e.g. Motion, Spindle, ATC..."
                  list="cat-list"
                  className={inputCls}
                />
                <datalist id="cat-list">
                  {existingCategories.map(c => <option key={c} value={c} />)}
                </datalist>
                {errors.category && <p className="text-red-400 text-xs mt-1">{errors.category}</p>}
              </div>

              <div className="col-span-2">
                <label className="block text-sm text-gray-300 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  placeholder="What does this code do?"
                  rows={2}
                  className={`${inputCls} resize-none`}
                />
              </div>

            </div>
          </section>

          {/* Syntax */}
          <section>
            <label className="block text-sm text-gray-300 mb-1">Syntax</label>
            <textarea
              value={form.syntax}
              onChange={e => set('syntax', e.target.value)}
              placeholder="G01 X_ Z_ F_"
              rows={2}
              className={`${inputCls} resize-none font-mono`}
            />
          </section>

          {/* Parameters */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                Parameters ({form.parameters.length})
              </p>
              <button
                onClick={addParam}
                className="text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium"
              >
                + Add Parameter
              </button>
            </div>

            {form.parameters.length > 0 && (
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 px-1 mb-1">
                  <div className="col-span-2 text-xs text-gray-500">Name</div>
                  <div className="col-span-7 text-xs text-gray-500">Description</div>
                  <div className="col-span-2 text-xs text-gray-500 text-center">Optional?</div>
                  <div className="col-span-1"></div>
                </div>

                {form.parameters.map((param, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={param.name}
                        onChange={e => setParam(i, 'name', e.target.value)}
                        placeholder="X"
                        className={`${smallInputCls} font-mono`}
                      />
                    </div>
                    <div className="col-span-7">
                      <input
                        type="text"
                        value={param.description}
                        onChange={e => setParam(i, 'description', e.target.value)}
                        placeholder="Parameter description"
                        className={smallInputCls}
                      />
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <input
                        type="checkbox"
                        checked={param.optional}
                        onChange={e => setParam(i, 'optional', e.target.checked)}
                        className="w-4 h-4 accent-blue-500 cursor-pointer"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        onClick={() => removeParam(i)}
                        className="text-gray-600 hover:text-red-400 transition-colors text-xl leading-none"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Example */}
          <section>
            <label className="block text-sm text-gray-300 mb-1">Example Code</label>
            <textarea
              value={form.example}
              onChange={e => set('example', e.target.value)}
              placeholder={'G97 S1200 M03\nG01 Z-50.0 F0.3'}
              rows={3}
              className={`${inputCls} resize-none font-mono`}
            />
          </section>

          {/* Troubleshooting Steps */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                Troubleshooting Steps ({form.troubleshooting.length})
              </p>
              <button
                onClick={addStep}
                className="text-xs text-orange-400 hover:text-orange-300 transition-colors font-medium"
              >
                + Add Step
              </button>
            </div>

            {form.troubleshooting.length > 0 && (
              <div className="space-y-2">
                {form.troubleshooting.map((step, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <span className="flex-shrink-0 w-5 h-5 bg-gray-700 text-gray-400 rounded-full flex items-center justify-center text-xs">
                      {i + 1}
                    </span>
                    <input
                      type="text"
                      value={step}
                      onChange={e => setStep(i, e.target.value)}
                      placeholder="Troubleshooting step..."
                      className={`${smallInputCls} flex-1`}
                    />
                    <button
                      onClick={() => removeStep(i)}
                      className="text-gray-600 hover:text-red-400 transition-colors text-xl leading-none flex-shrink-0"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Notes */}
          <section>
            <label className="block text-sm text-gray-300 mb-1">Notes / Warnings</label>
            <textarea
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
              placeholder="Important notes or warnings..."
              rows={2}
              className={`${inputCls} resize-none`}
            />
          </section>

        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-700 bg-gray-800/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors shadow-lg shadow-blue-900/40"
          >
            {isEdit ? 'Save Changes' : 'Add Entry'}
          </button>
        </div>

      </div>
    </div>
  )
}

// ================================================================
// MAIN APP
// ================================================================
export default function App() {
  const [entries, setEntries]                   = useState(DEFAULT_ENTRIES)
  const [selectedId, setSelectedId]             = useState(DEFAULT_ENTRIES[0].id)
  const [search, setSearch]                     = useState('')
  const [activeType, setActiveType]             = useState('All')
  const [activeCategory, setActiveCategory]     = useState('All')
  const [showModal, setShowModal]               = useState(false)
  const [editingEntry, setEditingEntry]         = useState(null)
  const [saveStatus, setSaveStatus]             = useState(null)

  useEffect(() => {
    fetch('/data.json')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setEntries(data)
          setSelectedId(data[0].id)
        }
      })
      .catch(() => {})
  }, [])

  const categories = useMemo(() => {
    const source = activeType === 'All' ? entries : entries.filter(e => e.type === activeType)
    return ['All', ...new Set(source.map(e => e.category).sort())]
  }, [entries, activeType])

  const existingCategories = useMemo(() =>
    [...new Set(entries.map(e => e.category))].sort(),
    [entries]
  )

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return entries.filter(e => {
      const matchType     = activeType === 'All'     || e.type === activeType
      const matchCategory = activeCategory === 'All' || e.category === activeCategory
      const matchSearch   = !q ||
        e.code.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.description?.toLowerCase().includes(q) ||
        e.notes?.toLowerCase().includes(q) ||
        e.troubleshooting?.some(s => s.toLowerCase().includes(q)) ||
        e.parameters?.some(p => p.description?.toLowerCase().includes(q))
      return matchType && matchCategory && matchSearch
    })
  }, [entries, search, activeType, activeCategory])

  const selectedEntry = entries.find(e => e.id === selectedId)

  const saveToGitHub = async (updatedEntries) => {
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/update-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: updatedEntries }),
      })
      if (!res.ok) throw new Error('API error')
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus(null), 3000)
    } catch (err) {
      console.error('Save failed:', err)
      setSaveStatus('error')
      setTimeout(() => setSaveStatus(null), 5000)
    }
  }

  const handleAdd = async (form) => {
    const newEntry       = { ...form, id: generateId(), userAdded: true }
    const updatedEntries = [...entries, newEntry]
    setEntries(updatedEntries)
    setSelectedId(newEntry.id)
    setShowModal(false)
    await saveToGitHub(updatedEntries)
  }

  const handleEditSave = async (form) => {
    const updatedEntry   = { ...editingEntry, ...form }
    const updatedEntries = entries.map(e => e.id === editingEntry.id ? updatedEntry : e)
    setEntries(updatedEntries)
    setEditingEntry(null)
    await saveToGitHub(updatedEntries)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this entry?')) return
    const updatedEntries = entries.filter(e => e.id !== id)
    setEntries(updatedEntries)
    setSelectedId(updatedEntries[0]?.id || null)
    await saveToGitHub(updatedEntries)
  }

  const handleTypeChange = (type) => {
    setActiveType(type)
    setActiveCategory('All')
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">

      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex-shrink-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              ⚙️ <span>Okuma Multus B400II Reference</span>
            </h1>
            <p className="text-gray-500 text-xs mt-0.5">
              OSP-P300S Control · Technician Reference · {entries.length} entries
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 shadow-lg shadow-blue-900/40"
          >
            + Add Entry
          </button>
        </div>
      </header>

      <div className="flex flex-1 max-w-7xl mx-auto w-full px-6 py-6 gap-6 overflow-hidden">

        {/* Sidebar */}
        <aside className="w-72 flex-shrink-0 flex flex-col gap-4 min-h-0">

          {/* Search */}
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">🔍</span>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search codes, functions..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-8 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Type Filter */}
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Type</p>
            <div className="flex flex-wrap gap-1.5">
              {['All', ...TYPES].map(type => {
                const style = TYPE_STYLES[type]
                const isActive = activeType === type
                return (
                  <button
                    key={type}
                    onClick={() => handleTypeChange(type)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors border ${
                      isActive
                        ? type === 'All'
                          ? 'bg-gray-600 text-white border-gray-500'
                          : `${style.badgeBg} ${style.badgeText}`
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white border-transparent'
                    }`}
                  >
                    {type}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Category</p>
            <div className="flex flex-wrap gap-1.5">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    activeCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Entry List */}
          <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
            {filtered.length === 0 ? (
              <div className="text-center py-8 text-gray-600">
                <p className="text-2xl mb-2">🔍</p>
                <p className="text-sm">No entries found</p>
              </div>
            ) : (
              filtered.map(e => (
                <EntryListItem
                  key={e.id}
                  entry={e}
                  isSelected={e.id === selectedId}
                  onClick={() => setSelectedId(e.id)}
                />
              ))
            )}
          </div>

        </aside>

        {/* Main Detail Panel */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          {selectedEntry ? (
            <EntryDetail
              entry={selectedEntry}
              onEdit={setEditingEntry}
              onDelete={handleDelete}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-600">
              <p className="text-6xl mb-4">⚙️</p>
              <p className="text-lg font-medium">Select an entry</p>
              <p className="text-sm">or search above</p>
            </div>
          )}
        </main>

      </div>

      {/* Save Toast */}
      {saveStatus && (
        <div className={`fixed bottom-5 right-5 px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl z-50 transition-all ${
          saveStatus === 'saving' ? 'bg-gray-700 text-gray-200' :
          saveStatus === 'saved'  ? 'bg-emerald-800 text-emerald-100' :
                                    'bg-red-900 text-red-200'
        }`}>
          {saveStatus === 'saving' ? '⏳ Saving...' :
           saveStatus === 'saved'  ? '✓ Saved' :
                                     '⚠️ Save failed — check console'}
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <EntryFormModal
          onClose={() => setShowModal(false)}
          onSave={handleAdd}
          existingCategories={existingCategories}
        />
      )}

      {/* Edit Modal */}
      {editingEntry && (
        <EntryFormModal
          onClose={() => setEditingEntry(null)}
          onSave={handleEditSave}
          existingCategories={existingCategories}
          initialData={editingEntry}
        />
      )}

    </div>
  )
}
