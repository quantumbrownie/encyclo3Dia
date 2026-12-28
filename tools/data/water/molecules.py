"""Makes site/data/water/liquid.bin and ice.bin: 192 water molecules moving, worked out from the forces between them. Takes a few minutes.
Needs openmm, genice2 and numpy. Run from anywhere: python3 molecules.py [ice or liquid, for just one]

Forces: the TIP4P/2005 model of water (Abascal and Vega, 2005). Liquid at 25 °C and ice at -10 °C, each at its measured density
(0.997 and 0.919 g/cm³), in a box that repeats in every direction. The ice starts as a perfect crystal from GenIce.
Each picture is the average of 40 femtoseconds, which takes out the fastest trembling.
Format: 4 numbers as float32 (molecules, pictures, femtoseconds between pictures, how many nm the largest whole number stands for), the box in nm (3 float32),
then for every picture and molecule: the oxygen's x, y, z as int16, and the direction of each hydrogen from it as two sets of 3 int8 (127 = one bond, 0.09572 nm), padded to an even length."""
import re, subprocess, sys
from pathlib import Path
import numpy as np
import openmm as mm
from openmm import app, unit

OUT = Path(__file__).resolve().parents[3] / 'site/data/water'; OUT.mkdir(parents=True, exist_ok=True)
SPAN = 4.0
gro = subprocess.run([str(Path(sys.executable).parent / 'genice2'), '1h', '--rep', '3', '2', '2', '--seed', '3', '--water', 'tip4p', '--format', 'gromacs'], capture_output=True, text=True, check=True).stdout.splitlines()
atoms = np.array([[float(l[i:i + 8]) for i in (20, 28, 36)] for l in gro[2:-1]]); box0 = np.array([float(x) for x in gro[-1].split()[:3]])
names = [l[8:15].strip() for l in gro[2:-1]]; k = len(atoms) // 192; atoms = atoms.reshape(192, k, 3)[:, :3]  # oxygen and two hydrogens
top = app.Topology(); chain = top.addChain()
for i in range(192):
    r = top.addResidue('HOH', chain); o = top.addAtom('O', app.element.oxygen, r)
    for h in ('H1', 'H2'): top.addBond(o, top.addAtom(h, app.element.hydrogen, r))
ff = app.ForceField('amber14/tip4pew.xml')

def run(name, kelvin, density, frames, gap, melt):
    side = (192 * 18.0153 / 6.02214e23 / density) ** (1 / 3) * 1e7
    scale = side / np.prod(box0) ** (1 / 3); box = box0 * scale; O = atoms[:, 0] * scale
    if melt:  # spread the same molecules through a cube
        box = np.full(3, side); O = atoms[:, 0] / box0 * side
    pos = np.concatenate([O[:, None], O[:, None] + atoms[:, 1:] - atoms[:, :1]], 1).reshape(-1, 3)
    m = app.Modeller(top, pos * unit.nanometer); m.topology.setPeriodicBoxVectors(np.diag(box) * unit.nanometer); m.addExtraParticles(ff)
    s = ff.createSystem(m.topology, nonbondedMethod=app.PME, nonbondedCutoff=.72 * unit.nanometer, constraints=app.HBonds, rigidWater=True)
    # TIP4P/2005 in place of TIP4P-Ew: the same shape, with other charges and sizes
    for f in s.getForces():
        if isinstance(f, mm.NonbondedForce):
            for i in range(f.getNumParticles()): f.setParticleParameters(i, *[(0, .31589, .7749), (.5564, 1, 0), (.5564, 1, 0), (-1.1128, 1, 0)][i % 4])
    for i in range(s.getNumParticles()):
        if s.isVirtualSite(i): w = .01546 / (.09572 * np.cos(np.radians(52.26))) / 2; s.setVirtualSite(i, mm.ThreeParticleAverageSite(i - 3, i - 2, i - 1, 1 - 2 * w, w, w))
    it = mm.LangevinMiddleIntegrator((420 if melt else kelvin) * unit.kelvin, 2 / unit.picosecond, .002 * unit.picoseconds); it.setRandomNumberSeed(5)
    sim = app.Simulation(m.topology, s, it, mm.Platform.getPlatformByName('CPU')); sim.context.setPositions(m.positions); sim.minimizeEnergy()
    if melt: sim.step(15000); it.setTemperature(kelvin * unit.kelvin)
    sim.step(25000 if melt else 8000); it.setFriction(.1 / unit.picosecond); it.setStepSize(.001 * unit.picoseconds); sim.step(500)
    seen = []
    for _ in range(frames * gap // 5 + 8):
        sim.step(5); seen.append(sim.context.getState(getPositions=True).getPositions(asNumpy=True).value_in_unit(unit.nanometer).reshape(192, 4, 3)[:, :3])
    seen = np.array(seen); step = gap // 5; P = np.array([seen[i * step:i * step + 8].mean(0) for i in range(frames)])
    P -= (np.floor(P[0, :, 0] / box) * box)[None, :, None]; P -= box / 2
    H = P[:, :, 1:] - P[:, :, :1]; H /= np.linalg.norm(H, axis=-1, keepdims=True)
    rec = np.zeros((frames, 192), dtype=[('o', '<i2', 3), ('h', 'i1', 6)]); rec['o'] = np.round(P[:, :, 0] / SPAN * 32767); rec['h'] = np.round(H * 127).reshape(frames, 192, 6)
    (OUT / f'{name}.bin').write_bytes(np.array([192, frames, gap, SPAN, *box], '<f4').tobytes() + rec.tobytes())
    # how many hydrogen bonds each molecule has: oxygens closer than 0.35 nm, with the hydrogen within 30 degrees of the line between them
    n = []
    for q in range(0, frames, 5):
        d = P[q, None, :, 0] - P[q, :, None, 0]; d -= np.round(d / box) * box; r = np.linalg.norm(d, axis=-1) + np.eye(192) * 9
        n.append(sum(((r < .35) & (np.einsum('ijk,ik->ij', d, H[q, :, j]) / r > np.cos(np.pi / 6))).sum() for j in (0, 1)) * 2 / 192)
    print(name, 'box', box.round(3), 'nm,', round(float(np.mean(n)), 2), 'hydrogen bonds a molecule,', (OUT / f'{name}.bin').stat().st_size // 1000, 'kB', flush=True)

for name, *how in (('ice', 263, .919, 40, 50, False), ('liquid', 298, .997, 120, 50, True)):
    if name in (sys.argv[1:] or [name]): run(name, *how)
