"""Rebuild with Blender in background mode. Coordinates in toy units, Z up."""
import bpy, bmesh, os, sys, math, random
from math import pi, sin, cos, sqrt, atan2
from mathutils import Vector, Matrix
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / '.cache'
out.mkdir(exist_ok=True)
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
preview = 'preview' in args
random.seed(8)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mats = {}
def rgb(c):
    def linear(v):
        x = int(v,16) / 255
        return ((x+.055)/1.055)**2.4 if x>.04045 else x/12.92
    return tuple(linear(c[i:i+2]) for i in (0,2,4))
def material(c):
    if c in mats: return mats[c]
    m = bpy.data.materials.new(c)
    m.diffuse_color = (*rgb(c),1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = m.diffuse_color
    bsdf.inputs['Roughness'].default_value = .54
    if c in ('F6AC42','DB8531','FFCF76'):
        bsdf.inputs['Metallic'].default_value = .38
        bsdf.inputs['Roughness'].default_value = .32
    mats[c] = m
    return m

def add(name,data,pos,parent,rot=(0,0,0)):
    ob = bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.parent=parent
    ob.location=pos
    ob.rotation_euler=rot
    return ob
def group(name,pos=(0,0,0),parent=None,rot=(0,0,0)):
    return add(name,None,pos,parent,rot)

def mesh(parent,verts,faces,col,p,r=(0,0,0),bevel=0,smooth=False):
    me = bpy.data.meshes.new(col)
    me.from_pydata(verts,[],faces)
    me.materials.append(material(col))
    ob=add('part',me,p,parent,r)
    if smooth or bevel:
        for face in me.polygons: face.use_smooth=True
    if bevel:
        b=ob.modifiers.new('Soft edge','BEVEL')
        b.width=bevel
        b.segments=3
        b.harden_normals=True
        b.limit_method='ANGLE'
        n=ob.modifiers.new('Painted face','WEIGHTED_NORMAL')
        n.keep_sharp=True
    return ob
def profile(parent,p,points,h,c,b=.01,r=(0,0,0)):
    pts=list(points)
    n=len(pts)
    if sum(x*pts[(i+1)%n][1]-y*pts[(i+1)%n][0] for i,(x,y) in enumerate(pts))<0: pts.reverse()
    vs=[(x,y,z) for z in [-h/2,h/2] for x,y in pts]
    fs=[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return mesh(parent,vs,fs,c,p,r,b)
def roundrect(w,d,rad):
    x=w/2-rad
    y=d/2-rad
    if not rad: return [(x,y),(-x,y),(-x,-y),(x,-y)]
    return [(cx+rad*cos(a*pi/16),cy+rad*sin(a*pi/16)) for i,(cx,cy) in enumerate(((x,y),(-x,y),(-x,-y),(x,-y))) for a in range(8*i,8*i+9)]
def box(parent,p,d,c,b=.02,r=(0,0,0),rad=0):
    return profile(parent,p,roundrect(d[0],d[1],rad),d[2],c,b,r)
def orb(parent,p,d,c,r=(0,0,0),n=16):
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=max(n//2,6),radius=1)
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    vs=[(v.co.x*d[0],v.co.y*d[1],v.co.z*d[2]) for v in bm.verts]
    fs=[[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return mesh(parent,vs,fs,c,p,r,smooth=True)
def cyl(parent,p,rad,h,c,b=.01,r=(0,0,0),n=16):
    return profile(parent,p,[(rad*cos(i*2*pi/n),rad*sin(i*2*pi/n)) for i in range(n)],h,c,b,r)
def pipe(parent,pts,size,col,cyclic=False):
    curve=bpy.data.curves.new('trim','CURVE')
    curve.dimensions='3D'
    curve.bevel_resolution=2
    curve.bevel_depth=size
    curve.use_fill_caps=True
    s=curve.splines.new('POLY')
    s.points.add(len(pts)-1)
    for a,q in zip(s.points,pts): a.co=(*q,1)
    s.use_cyclic_u=cyclic
    curve.materials.append(material(col))
    return add('trim',curve,(0,0,0),parent)
X=(pi/2,0,0)
Y=(0,pi/2,0)
yellow='FFBD26'
light='FFDA59'
orange='F69B14'
brass='FFCF76'
tan='B75A27'
leather='874228'
hide='A04B22'
ivory='FFFAE6'
navy='20384A'
window='254457'
red='DF4923'
tire='283444'
world=group('Koper')
base=group('Cangkang',parent=world)
lid=group('Engsel',(0,2.61,.0),world,(-.15,0,0))
box(base,(0,0,-.76),(10,5.96,1.51),yellow,.29,rad=.84)
box(base,(0,0,-.10),(10.04,6.01,.24),orange,.085,rad=.84)
box(base,(0,0,.015),(10.1,6.06,.19),light,.08,rad=.84)
box(base,(0,0,.076),(9.72,5.68,.09),'F19A21',.036,rad=.72)
for z,col in ((-1.275,'F1A021'),(-.27,'FFDE67')):
    pipe(base,[(x,y,z) for x,y in roundrect(9.99,5.95,.85)],.026,col,True)
# Protective leather corners and brass studs
for i in (-1,1):
    for j in (-1,1):
        anchor=group('Sudut',(i*4.14,j*2.11,-1),base,(0,0,atan2(j,i)-pi/4))
        pts=[(r*cos(k*pi/20),r*sin(k*pi/20)) for r in [.927,.68] for k in (range(11) if r>.8 else range(10,-1,-1))]
        profile(anchor,(0,0,-.02),pts,.81,hide,.08)
        for a in (pi*.09,pi*.40):
            orb(anchor,(.93*cos(a),.93*sin(a),.21),(.066,.066,.066),brass)
        box(base,(4*i,2.05*j,-1.54),(.78,.70,.26),leather,.11)
    strap=group('Tali',(i*3.24,0,0),base)
    box(strap,(0,-2.965,-.795),(.67,.18,1.42),tan,.08)
    for j in (-1,1):
        for k in range(7):
            box(strap,(.238*j,-3.059,-.4-k*.155),(.017,.013,.067),'F8BF70',.006)
    box(strap,(0,-3.09,-.27),(.79,.19,.76),'DB8531',.09)
    box(strap,(0,-3.17,-.245),(.725,.135,.67),brass,.06)
    box(strap,(0,-3.213,-.265),(.55,.11,.49),'CB7624',.05)
    box(strap,(0,-3.253,-.12),(.42,.09,.53),'FFE295',.04)
    cyl(strap,(0,-3.31,-.215),.068,.03,hide,.012,X)
    cyl(strap,(0,-3.063,-1.18),.066,.03,brass,.012,X)
    box(base,(i*1.36,-3.045,-.78),(.57,.26,.61),'F6AC42',.095)
    box(base,(i*1.36,-3.16,-.78),(.42,.25,.44),brass,.08)
    cyl(base,(i*1.36,-3.27,-.78),.154,.12,leather,.03,X)
    for j in (-1,1):
        cyl(base,(i*1.36,-3.25,-.78+j*.23),.044,.025,'DB8531',.01,X)
handle=[(-1.36,-3.23),(-1.36,-3.56)]+[(-.96+.4*cos(t*pi/16),-3.56+.4*sin(t*pi/16)) for t in range(16,25)]
handle=handle+[(-x,y) for x,y in reversed(handle)]
pipe(base,[(x,y,-.78) for x,y in handle],.164,leather)
box(base,(0,-3.96,-.78),(1.96,.408,.395),hide,.18)
for i in [-1,1]: cyl(base,(.924*i,-3.96,-.78),.21,.12,brass,.02,Y)
for i in range(13):
    box(base,(-.77+i*.128,-3.988,-.58),(.067,.021,.012),'FFBD6B',.005)

# The sky sits inside the rounded lid. Build in its own XY plane.
sky=group('Langit',(0,0,2.665),lid,X)
box(sky,(0,0,-.21),(10,5.93,.87),yellow,.23,rad=.84)
box(sky,(0,0,.165),(9.99,5.93,.27),light,.11,rad=.83)
box(sky,(0,0,.256),(9.57,5.51,.14),orange,.058,rad=.66)
box(sky,(0,0,.30),(9.41,5.37,.15),'83D6F5',.064,rad=.63)
for z,sz in [(.39,.084),(.312,.024)]:
    pipe(sky,[(x,y,z) for x,y in roundrect(9.55 if z>.35 else 9.79,5.47 if z>.35 else 5.7,.72)],sz,'FFCB3F',True)
for i in [-1,1]:
    box(sky,(i*3.24,2.86,-.145),(.70,.26,.81),tan,.115)
    box(sky,(i*3.24,2.836,.295),(.7,.32,.135),'FBB03A',.055)
    cyl(sky,(i*3.24,2.82,.374),.065,.033,brass,.01)
    box(sky,(i*3.24,.0,-.67),(.7,5.64,.11),tan,.05)
    # Feet of the leather straps on the back
    for j in [-1,1]: cyl(sky,(i*3.24,2.28*j,-.734),.075,.03,brass)
# Travel stickers on the outside of the lid, visible during the opening.
stamp=group('Prangko',(-.58,.24,-.651),sky,(pi,0,.15))
box(stamp,(0,0,0),(3.31,2.17,.061),ivory,.017,rad=.17)
box(stamp,(0,0,.038),(3.048,1.905,.041),'69CBDE',.011,rad=.1)
cyl(stamp,(.81,.464,.067),.325,.042,'FFDA48',.009,n=24)
profile(stamp,(0,0,.067),[(-1.49,-.67),(-.56,.733),(.601,-.668)],.05,'248377')
profile(stamp,(0,0,.10),[(-.854,.29),(-.56,.733),(-.18,.28),(-.49,.38),(-.614,.261)],.029,ivory)
profile(stamp,(0,0,.111),[(-.69,-.76),(.57,.324),(1.5,-.61),(1.5,-.92),(-.68,-.92)],.053,'6EAD4E')
box(stamp,(0,-.794,.14),(3.03,.31,.061),'377E45',.019)
for i in range(3):
    box(stamp,(-1.05+.153*i,.544+.106*(i%2),.09),(.178,.079,.037),ivory,.015,(0,0,.42 if i==0 else -.46))
badge=group('Pesawat',(1.79,-.57,-.66),sky,(pi,0,-.18))
cyl(badge,(0,0,0),.778,.065,ivory,.017,n=32)
cyl(badge,(0,0,.042),.674,.047,'E86133',.012,n=32)
profile(badge,(0,0,.086),[(-.531,.14),(.47,.396),(.08,-.514),(-.069,-.178),(-.239,-.314),(-.22,-.028)],.036,ivory)
profile(badge,(0,0,.116),[(-.22,-.028),(.47,.396),(-.069,-.178),(-.239,-.314)],.028,'75BEBD')
sun=group('Matahari',(2.56,1.45,.434),sky)
orb(sun,(0,0,0),(.605,.605,.184),'FFD039',n=24)
for k in range(12):
    a=pi*k/6
    box(sun,(.851*cos(a),.851*sin(a),-.005),(.27,.085,.074),'FFDA45',.034,(0,0,a))
def cloud(x,y,z,scale):
    g=group('Awan',(x,y,z),sky)
    g.scale=(scale,)*3
    for a,b,rad in [(-.77,-.05,.30),(-.44,.11,.38),(.03,.22,.53),(.55,.09,.39),(.84,-.05,.255)]:
        orb(g,(a,b,.05),(rad,.92*rad,rad*.68),'FFFEF6',n=18)
    box(g,(0,-.13,.06),(1.95,.364,.38),'FFFEF6',.16)
cloud(-2.93,1.51,.55,1.01)
cloud(-.46,1.98,.51,.51)
cloud(3.83,.88,.54,.69)
cloud(.79,.81,.81,.79)
mountains=group('Pegunungan',parent=sky)
for x,y,z,w,h,c in [(-3.2,-1.54,.57,1.7,2.57,'73BCAE'),(-.93,-1.73,.62,2.55,3.12,'56AE98'),(1.53,-1.64,.63,1.5,2.17,'489E8C'),(2.9,-1.60,.84,1.67,2.38,'77BEB0'),(-2.17,-1.66,.96,2.34,2.18,'81BD6C'),(.23,-1.93,1.05,1.94,2.21,'82C557'),(3.23,-1.45,1.08,1.35,1.87,'5CAF66')]:
    orb(mountains,(x,y,z),(w,h,.44),c,n=28)

# Cut banks of the river into concentric rice terraces.
land=group('Lembah',parent=world)
box(land,(0,0,.14),(9.46,5.42,.16),'41C6D4',.06,rad=.66)
for side in (-1,1):
    def bank(t): return .61*math.sin(t*1.65)+.25+side*(1.08-.17*t)
    for k in range(4):
        y0=-2.68+(.18*k if k<2 else 1.68+(k-2)*1.93)
        edge=4.69-.055*k
        pts=[(bank(y0+i*(2.53-y0)/22)+side*k*.36,y0+i*(2.53-y0)/22) for i in range(23)]
        pts+=[(side*(edge-.73),2.53),(side*edge,2.08),(side*edge,y0+.59)]
        pts+=[(side*(edge-.59+.59*cos(i*pi/16)),y0+.59-.59*sin(i*pi/16)) for i in range(1,9)]
        profile(land,(0,0,.279+k*.282),pts,.36,['679B47','8DC747','95CB4D','ADD947'][k],.086)
        if k==0: continue
        profile(land,(0,0,.411+k*.282),pts,.135,['95C941','AFD946','BCE154','C0D853'][k],.057)
for i in range(20):
    x=random.uniform(-.64,1.23)
    y=random.uniform(-2.65,-1.37)
    box(land,(x,y,.227),(random.uniform(.10,.38),.046,.019),'9EEBE5',.009)
for x,y,s in [(-.5,-2.25,.19),(1.96,-2.34,.32),(1.69,-2.49,.14),(-.71,-2.39,.102),(-.95,-1.95,.26),(1.43,-1.69,.176)]:
    orb(land,(x,y,.23),(s,s*.8,s*.86),'EEEAD0')
def tree(x,y,z,h,c,kind=0):
    g=group('Pohon',(x,y,z),land)
    g.scale=(h,)*3
    cyl(g,(0,0,.32),.047,.64,'8E4C28',.011,n=10)
    if kind==2:
        for i in range(3):
            rr=.255-i*.039
            orb(g,(0,0,.405+i*.192),(rr,rr,.219),c,n=12)
    else:
        w=.218 if not kind else .319
        leaf=orb(g,(0,0,.646),(w,w,.427 if not kind else .341),c,n=16)
        for v in leaf.data.vertices:
            v.co.x*=1-v.co.z*.62
            v.co.y*=1-v.co.z*.62
        if kind:
            for i in (-1,1):
                cyl(g,(i*.078,-.11,.403),.024,.267,'8E4C28',.008,(.52,i*.75,0),n=8)
for x,y,h,c,k in [(-4.13,1.46,1.95,'218255',0),(-3.68,.77,1.26,'68B447',1),(-1.01,1.63,1.71,'198561',0),(-.45,1.72,1.36,'69B646',2),(.44,1.86,1.78,'399453',1),(1.20,1.48,1.25,'238B5A',0),(3.89,1.39,2.21,'167E56',0),(3.22,1.62,1.78,'55A849',1),(4.09,.62,1.3,'89BD3D',1)]:
    tree(x,y,1.13,h,c,k)
for x,y,h,c,k in [(-4.27,-1.45,1.15,'267A4A',2),(-3.84,-2.15,.72,'5FAA36',1),(3.95,-1.86,1.6,'21885C',2),(3.45,-2.15,1.1,'86B439',0)]:
    tree(x,y,.648,h,c,k)
def house(x,y,z,scale,tilt):
    g=group('Rumah',(x,y,z),land,(0,0,tilt))
    g.scale=(scale,)*3
    box(g,(0,0,.55),(1.61,1.25,1.20),'FFE7A8',.05)
    profile(g,(0,0,1.13),[(-.80,-.08),(.80,-.08),(0,.72)],1.23,'FFEDBE',.03,X)
    for i in (-1,1):
        a=(0,i*.69,0)
        box(g,(i*.448,0,1.495),(1.33,1.63,.184),'C94422',.05,a)
        for j in range(9):
            cyl(g,(i*.505,.184*j-.74,1.545),.084,1.34,'ED5625',.024,(0,i*.69+pi/2,0),n=12)
        for j in (-1,1):
            box(g,(i*.81,.32*j,.66),(.089,.399,.47),'ECA244',.035)
            box(g,(i*.84,.32*j,.66),(.059,.31,.379),window,.023)
        box(g,(i*.529,-.623,.61),(.35,.089,.433),ivory,.036)
        box(g,(i*.529,-.668,.61),(.25,.038,.31),window,.016)
        box(g,(i*.529,-.692,.61),(.033,.015,.31),ivory,.007)
    cyl(g,(0,0,1.946),.102,1.68,'E94B22',.026,X)
    box(g,(.53,.31,1.87),(.26,.312,.75),'CA602D',.042)
    box(g,(.53,.31,2.23),(.36,.396,.15),'FC8539',.036)
    box(g,(0,-.647,.425),(.49,.109,.88),tan,.044)
    box(g,(0,-.691,.399),(.38,.066,.78),'209687',.032)
    orb(g,(-.117,-.743,.44),(.043,)*3,light)
    cyl(g,(0,-.656,1.291),.183,.08,'F6AA42',.017,X)
    cyl(g,(0,-.697,1.291),.127,.034,window,.012,X)
house(-2.22,1.235,1.28,1.16,-.12)
house(2.29,1.43,1.18,.72,-.32)
for i in [-1,1]:
    for k in range(6):
        box(land,(i*(2.1+.262*k),.22,1.266),(.108,.103,.514),ivory,.038)
    for h in (1.15,1.35):
        box(land,(i*2.763,.265,h),(1.51,.093,.079),ivory,.02)
for i in range(55):
    x=random.choice([-1,1])*random.uniform(2.42 if i%2 else 2.55,4.11)
    y=random.uniform(-2.51,-1.85)
    if x<0: x+=.59
    s=random.uniform(.05,.155)
    if i%3:
        orb(land,(x,y,.69),(s,s,s*1.24),random.choice(['61A93C','459A42','41994F','86C445']),n=10)
    else:
        cyl(land,(x,y,.824),.025,.28,'458B44',0,n=8)
        orb(land,(x,y,.984),(.084,.084,.088),random.choice([ivory,'FE7129','FFBE17']),n=10)
def track(t): return -1.207+.043*t*t
def slope(t): return atan2(.086*t,1)
def crossing(rail):
    bridge=group('Jembatan' if rail else 'Jalan')
    for mid in (-2.44,-.81,.81,2.44):
        g=group('Lengkung',(mid,track(mid),0),bridge,(0,0,slope(mid)))
        arc=[(.67*cos(i*pi/18),.345+.55*sin(i*pi/18)) for i in range(19)]
        profile(g,(0,0,0),[(-.86,.202),(-.86,.996),(.86,.996),(.86,.202),(.67,.202),*arc,(-.67,.202)],.924,'C95731' if rail else 'DCA964',.027,X)
        pipe(g,[(x,-.465,z) for x,z in arc],.047,'F68A50' if rail else 'F8C979')
    for i in range(28):
        x=(i-13.5)*.327
        g=group('Lintasan',(x,track(x),1),bridge,(0,0,slope(x)))
        box(g,(0,0,.028),(.37,1.099,.159),'F78742' if rail else '656064',.02)
        if rail: box(g,(0,0,.134),(.176,1.042,.111),'825139',.028)
        elif i%2: box(g,(0,.36,.112),(.324,.073,.02),ivory,.009)
    for j in (-1,1):
        pipe(bridge,[(x*.23,track(x*.23)+(.347 if rail else .51)*j,1.208 if rail else 1.117) for x in range(-20,21)],.046,navy if rail else ivory)
    return bridge
def wheels(g,x,z,rad,d):
    for i in (-1,1):
        wheel=group('Roda',(x,i*d,z),g)
        cyl(wheel,(0,0,0),rad,.167,tire,.037,X,n=20)
        cyl(wheel,(0,.091*i,0),rad*.584,.05,'D2D6CE',.015,X)
        cyl(wheel,(0,.125*i,0),rad*.29,.035,'536576',.009,X)
        for k in range(3):
            a=k*2*pi/3
            cyl(wheel,(rad*.44*sin(a),.12*i,rad*.44*cos(a)),rad*.076,.015,'7D8D93',0,X,n=7)

def train(cab):
    g=group('Lokomotif' if cab else 'Gerbong')
    w=2.76 if cab else 2.43
    for x in (-1,1): wheels(g,x*w*.294,.166,.174,.343)
    box(g,(0,0,.274),(w,.89,.20),navy,.063)
    box(g,(0,0,.597),(w,.931,.531),ivory if cab else 'DBE4EA',.084)
    box(g,(0,0,.503),(w+.034,.954,.261 if cab else .108),'F46924',.047)
    if cab:
        box(g,(-.801,0,1.018),(1.137,1.032,.821),ivory,.144)
        box(g,(-.797,0,1.424),(1.178,1.06,.149),'E3E7E4',.071)
        box(g,(-.799,0,1.034),(1.148,1.054,.438),window,.075)
        box(g,(-1.382,0,1.04),(.053,.066,.457),ivory,.024)
        for i in (-1,1):
            box(g,(-.706,.528*i,1.018),(.051,.039,.426),ivory,.016)
            box(g,(-.32,.521*i,.959),(.115,.047,.656),ivory,.02)
            box(g,(.437,.457*i,.877),(1.104,.064,.339),orange,.02)
            for j in range(7):
                box(g,(.015+.144*j,i*.496,.877),(.059,.028,.243),'994327',.012)
            cyl(g,(-1.394,i*.299,.636),.107,.071,navy,.023,Y)
            cyl(g,(-1.44,i*.299,.636),.077,.047,'FFEC97',.019,Y)
            cyl(g,(-1.371,i*.106,1.354),.069,.079,navy,.021,Y)
            cyl(g,(-1.414,i*.106,1.354),.049,.033,'FFE690',.014,Y)
        box(g,(.507,0,.936),(1.659,.896,.449),'F77727',.094)
        box(g,(.45,0,1.157),(1.473,.927,.116),'FF9E38',.054)
        for x in (.15,.877):
            cyl(g,(x,0,1.23),.228,.123,navy,.034)
            cyl(g,(x,0,1.296),.154,.041,'607582',.017)
        box(g,(-1.401,0,.307),(.31,1.113,.295),red,.065)
        for i in (-1,1): cyl(g,(-1.589,i*.32,.369),.071,.121,navy,.02,Y)
        box(g,(-1.555,0,.235),(.212,.202,.177),navy,.04)
        box(g,(-1.389,0,.783),(.081,.956,.071),'FF832D',.031)
    else:
        box(g,(0,0,.967),(w,.954,.741),'F6F5E9',.108)
        box(g,(0,0,1.32),(w+.03,1.01,.133),'CBD3DC',.055)
        for i in (-1,1):
            for k in range(5):
                box(g,(-.767+k*.385,i*.469,.976),(.299,.071,.367),window,.034)
            for k in (-1,1):
                box(g,(k*1.058,i*.468,.881),(.153,.05,.82),'FF7623',.025)
        box(g,(-1.31,0,.776),(.243,.685,.816),'384654',.057)
    return g

def setup_camera(location,target,width,w,h,samples):
    scene.world=bpy.data.worlds.new('Daylight')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes['Background'].inputs
    bg['Color'].default_value=(.88,.932,1,1)
    bg['Strength'].default_value=.535
    def light_at(p,size,power,col):
        data=bpy.data.lights.new('softbox','AREA')
        data.energy=power
        data.shape='DISK'
        data.size=size
        data.color=col
        ob=add('softbox',data,p,None)
        ob.rotation_euler=(Vector((0,0,.5))-Vector(p)).to_track_quat('-Z','Y').to_euler()
    light_at((-6,-7,11),5,1650,(1,.868,.675))
    light_at((5,-5,6),5,435,(1,.96,.897))
    light_at((2,4,9),5,1200,(1,.919,.746))
    data=bpy.data.cameras.new('Diorama')
    data.type='ORTHO'
    data.ortho_scale=width
    cam=add('Kamera',data,location,None)
    cam.rotation_euler=(Vector(target)-Vector(location)).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.engine='CYCLES'
    scene.cycles.samples=samples
    scene.cycles.max_bounces=5
    scene.cycles.use_denoising=True
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.view_settings.exposure=-.34

def show(objects):
    def top(o):
        while o.parent: o=o.parent
        return o
    for o in scene.objects:
        if o.type in ('MESH','CURVE'): o.hide_render = top(o) not in objects
def render(name):
    scene.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
def place(g,x):
    g.location=(x,track(x),1.254)
    g.rotation_euler.z=slope(x)

rail=crossing(True)
loco=train(True)
wagons=[train(False),train(False)]
place(loco,-2.421)
place(wagons[0],.292)
place(wagons[1],2.889)
if 'hero' in args or preview:
    factor=1 if preview else 2
    setup_camera((-9.4,-17,10.54),(-.38,0,2.20),12.48,800*factor,698*factor,4 if preview else 24)
    render('rough' if preview else 'kereta')
def mpv():
    g=group('Mobil')
    mint='08BBA8'
    box(g,(0,0,.58),(3.28,1.47,.76),mint,.218)
    box(g,(.19,0,1.047),(2.74,1.404,.921),mint,.268)
    box(g,(.18,0,1.136),(2.762,1.437,.582),window,.197)
    for i in (-1,1):
        wheels(g,1.014*i,.351,.351,.68)
        for x in (-.97,-.034,.919,1.382):
            box(g,(x,.70*i,1.12),(.096,.069,.561),mint,.029)
        for x in (-.242,.68):
            box(g,(x,.755*i,.777),(.194,.037,.053),ivory,.016)
        box(g,(-.935,i*.855,.976),(.237,.27,.16),mint,.067)
        box(g,(-1.598,i*.411,.728),(.143,.371,.208),ivory,.069)
        box(g,(1.6,i*.554,.631),(.118,.208,.29),red,.055)
        box(g,(.22,i*.449,1.527),(1.791,.08,.092),navy,.034)
    box(g,(-1.632,0,.368),(.106,1.206,.142),navy,.05)
    box(g,(-1.642,0,.648),(.099,.481,.166),window,.047)
    return g

def bus():
    g=group('Bus')
    coral='FF6546'
    box(g,(0,0,1.037),(4.57,1.404,1.66),coral,.202)
    box(g,(0,0,1.866),(4.48,1.38,.185),ivory,.081)
    box(g,(0,0,1.291),(4.61,1.446,.843),window,.141)
    box(g,(.37,0,1.983),(2.213,1.033,.165),'E4DCCE',.064)
    box(g,(0,0,.831),(4.597,1.446,.132),ivory,.049)
    for i in (-1,1):
        wheels(g,i*1.31,.322,.322,.683)
        for k in range(7):
            box(g,(-1.892+k*.648,i*.721,1.296),(.078,.064,.885),coral,.031)
        box(g,(-2.297,i*.434,.559),(.104,.326,.18),ivory,.04)
        box(g,(-2.215,i*.81,1.315),(.134,.267,.26),navy,.058)
    box(g,(-2.293,0,.357),(.161,1.256,.182),navy,.065)
    box(g,(-2.316,0,1.51),(.042,.698,.094),orange,.021)
    door=group('Pintu',(-1.593,-.714,.917),g)
    box(door,(-.31,0,0),(.652,.085,1.365),navy,.038)
    for k in range(2):
        box(door,(-.134-k*.339,-.049,0),(.255,.039,1.21),'517181',.018)
    return g

def motor():
    g=group('Motor')
    for i in (-1,1):
        wheel=group('Roda',(.921*i,0,.36),g)
        cyl(wheel,(0,0,0),.36,.217,tire,.059,X,24)
        cyl(wheel,(0,0,0),.234,.226,'C3CDD2',.025,X,24)
        cyl(wheel,(0,0,0),.116,.261,navy,.013,X,16)
        for k in range(5):
            cyl(wheel,(.169*cos(k*pi*.4),0,.169*sin(k*pi*.4)),.033,.239,navy,.005,X,8)
        cyl(g,(-.827,.141*i,.62),.054,.595,'ABB1B2',.016,(0,.35,0))
        box(g,(-.53,.406*i,1.305),(.136,.418,.121),leather,.051)
        cyl(g,(-.609,.35*i,1.478),.025,.407,navy,.005,(i*-.42,0,0))
        orb(g,(-.61,.43*i,1.68),(.123,.058,.112),navy)
    box(g,(0,0,.338),(1.522,.549,.142),orange,.068)
    orb(g,(-.92,0,.647),(.426,.216,.138),yellow)
    orb(g,(.7,0,.7),(.659,.44,.403),yellow)
    box(g,(.579,0,1.089),(1.23,.727,.186),leather,.091)
    orb(g,(-.615,0,.893),(.154,.405,.653),yellow,(0,.121,0))
    cyl(g,(-.568,0,1.365),.217,.33,yellow,.03,Y)
    cyl(g,(-.737,0,1.365),.173,.066,ivory,.028,Y)
    cyl(group('Standar',(.233,-.245,.237),g),(0,0,0),.029,.471,navy,.008,(.38,-.29,0))
    helmet=group('Helm',(.773,0,1.228),g)
    orb(helmet,(0,0,.205),(.396,.357,.371),'F16133')
    orb(helmet,(-.214,0,.14),(.255,.363,.184),window)
    box(helmet,(0,0,-.019),(.694,.591,.081),navy,.036)
    box(group('Gesper',(.141,-.257,-.061),helmet),(0,-.07,-.066),(.087,.074,.262),navy,.027)
    return g

# Flatten stationary parts into one draw call per pivot, packing paint into vertex colors.
def export_model(name,roots):
    import json,struct
    from mathutils import Quaternion
    from array import array
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    data=bytearray()
    gltf={'asset':{'version':'2.0','generator':'Koper Safarku'},'scenes':[{'nodes':[]}],'scene':0,
          'nodes':[],'meshes':[],'bufferViews':[],'accessors':[],
          'materials':[{'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.73}}]}
    def pack(values,typ,dims):
        while len(data)%4: data.append(0)
        buf=values.tobytes()
        view=len(gltf['bufferViews'])
        gltf['bufferViews'].append({'buffer':0,'byteOffset':len(data),'byteLength':len(buf)})
        data.extend(buf)
        d={'bufferView':view,'componentType':typ,'count':len(values)//dims,'type':'VEC'+str(dims) if dims>1 else 'SCALAR'}
        if typ==5126:
            d['min']=[min(values[i::dims]) for i in range(dims)]
            d['max']=[max(values[i::dims]) for i in range(dims)]
        if typ in [5120,5121]: d['normalized']=True
        gltf['accessors'].append(d)
        return view
    def batch(g,pivot=None):
        idx=len(gltf['nodes'])
        node={'name':g.name.split('.')[0]}
        gltf['nodes'].append(node)
        pos=array('f')
        normal=array('b')
        color=array('B')
        indices=[]
        children=[]
        pivots=[]
        def collect(obj):
            for part in obj.children:
                if part.type=='EMPTY' and part.name.split('.')[0] in ('Roda','Standar','Engsel','Awan','Matahari','Pegunungan','Lembah','Pohon','Rumah','Pintu','Helm','Gesper','Bungkus','Kunci','Bagasi','Sabuk','Kipas','RodaTarik','KantongAngin','Bendera','LampuSuar','PelampungLaut'):
                    pivots.append(part)
                elif part.type=='EMPTY': collect(part)
                else: children.append(part)
        collect(g)
        if pivot is not None:
            transform=pivot.matrix_world.inverted() @ g.matrix_world
            (a,b,c),q,scale=transform.decompose()
            node['scale']=[scale.x,scale.z,scale.y]
            node['translation']=[a,c,-b]
            node['rotation']=[q.x,q.z,-q.y,q.w]
        basis=g.matrix_world.inverted()
        for item in children:
            ob=item.evaluated_get(deps)
            me=ob.to_mesh()
            mat=basis @ item.matrix_world
            norm=mat.to_3x3().inverted().transposed()
            col=tuple(round(255*x) for x in me.materials[0].diffuse_color)
            memo={}
            ns=me.corner_normals
            for t in me.loop_triangles:
                for v,l in zip(t.vertices,t.loops):
                    nx,ny,nz=(norm @ ns[l].vector).normalized()
                    key=(v,round(nx*127),round(nz*127),round(-ny*127))
                    if key not in memo:
                        memo[key]=len(pos)//3
                        x,y,z=mat @ me.vertices[v].co
                        pos.extend((round(x,4),round(z,4),round(-y,4)))
                        normal.extend((*key[1:],0))
                        color.extend(col)
                    indices.append(memo[key])
            ob.to_mesh_clear()
        if pos:
            large=len(pos)//3>65534
            attrs={'POSITION':pack(pos,5126,3),'NORMAL':pack(normal,5120,4),'COLOR_0':pack(color,5121,4)}
            gltf['bufferViews'][attrs['NORMAL']]['byteStride']=4
            gltf['accessors'][attrs['NORMAL']]['type']='VEC3'
            gltf['extensionsUsed']=['KHR_mesh_quantization']
            gltf['extensionsRequired']=['KHR_mesh_quantization']
            node['mesh']=len(gltf['meshes'])
            gltf['meshes'].append({'primitives':[{'attributes':attrs,'material':0,'indices':pack(array('I' if large else 'H',indices),5125 if large else 5123,1)}]})
        if pivots: node['children']=[batch(o,g) for o in pivots]
        return idx
    gltf['scenes'][0]['nodes']=[batch(o) for o in roots]
    while len(data)%4: data.append(0)
    gltf['buffers']=[{'byteLength':len(data)}]
    meta=json.dumps(gltf,separators=(',',':')).encode()
    while len(meta)%4: meta+=b' '
    with open(root/'public'/'models'/(name+'.glb'),'wb') as f:
        f.write(struct.pack('<4s4I',b'glTF',2,28+len(data)+len(meta),len(meta),0x4e4f534a))
        f.write(meta)
        f.write(struct.pack('<I4s',len(data),b'BIN\0'))
        f.write(data)
    print(name,len(data))

if 'penanda' in args or 'models' in args:
    tea=group('KebunTeh')
    for row,x0,y0,z0,count in [(0,-3.34,-2.36,.75,5),(1,-3.42,-1.96,.79,5),
                                (2,-3.50,-1.57,.84,4),(0,2.27,-2.32,.76,4),(1,2.44,-1.96,.79,3)]:
        for j in range(count):
            x=x0+.322*j
            y=y0+.034*j
            z=z0+.031*cos(2*j+row)
            c=['208452','479E37','56AD3E'][row]
            orb(tea,(x,y,z),(.236,.215,.221),c,n=10)
            for side in (-1,1):
                orb(tea,(x+.065*side,y,z+.19),(.117,.077,.048),'A4D440',(0,-side*.48,.21),n=8)
    export_model('kebun-teh',[tea])
    stop=group('Halte')
    pole=group('Tiang',(-3.42,.33,1.02),stop)
    cyl(pole,(0,0,.68),.054,1.37,navy)
    box(pole,(0,0,1.52),(.72,.115,.73),'14748C',.047)
    box(pole,(0,-.066,1.54),(.509,.044,.412),ivory,.02)
    box(pole,(0,-.101,1.58),(.4,.03,.153),navy,.01)
    for i in (-1,1):
        cyl(pole,(.158*i,-.098,1.337),.061,.035,navy,.008,X)
        cyl(pole,(.153*i,-.098,1.424),.035,.035,orange,.008,X)
    bench=group('Bangku',(3,.34,1.16),stop)
    for x in [-.52,.52]: box(bench,(x,0,.296),(.125,.244,.628),navy)
    box(bench,(0,-.11,.45),(1.49,.407,.117),'EF7C37',.04)
    box(bench,(0,.06,.685),(1.49,.102,.277),'FF9845',.037)
    export_model('halte',[stop])
    sign=group('Sinyal')
    post=group('TiangRel',(3.47,.14,1.07),sign)
    for i in range(6):
        cyl(post,(0,0,.116+i*.218),.064,.22,ivory if i%2 else navy,.008)
    for side in (-1,1):
        rot=(0,side*.59,0)
        box(post,(0,.072*side,1.29),(1.03,.084,.167),red,.026,rot)
        box(post,(0,.072*side-.046,1.29),(.87,.037,.079),ivory,.014,rot)
    for x in (-.145,.145):
        cyl(post,(x,0,.87),.145,.164,navy,.017,X)
        cyl(post,(x,-.091,.87),.088,.044,'FF482C',.01,X)
    export_model('sinyal',[sign])

if 'animasi' in args:
    export_model('koper',[world])
    export_model('motor',[motor()])
if 'tertutup' in args:
    setup_camera((-9.4,-17,8.19),(-.38,0,-.15),12.48,1040,907,14)
    lid.rotation_euler.x=pi/2
    lid.location.z=.48
    show([world])
    for part in [land,mountains,sun,*[o for o in scene.objects if o.name.startswith('Awan')]]:
        for obj in part.children_recursive: obj.hide_render=True
    render('tertutup')
    lid.rotation_euler.x=-.15
    lid.location.z=0

if any(k in args for k in ['models','toys','posters']):
    road=crossing(False)
    models={'kereta':loco,'mobil':mpv(),'bus':bus(),'motor':motor()}
    if 'models' in args:
        for key,entities in [('koper',[world]),('rel',[rail]),('jalan',[road]),('gerbong',[wagons[0]])]:
            export_model(key,entities)
        for key,m in models.items(): export_model(key,[m])
    if 'posters' in args:
        setup_camera((-9.4,-17,10.54),(-.38,0,2.20),12.48,1120,977,12)
        for veh,m in models.items():
            if veh=='kereta': continue
            m.location=(0,-1.12,1.12)
            m.rotation_euler.z=-.15
            show([world,road,m])
            render(veh)
    if 'toys' in args:
        setup_camera((-7,-8,4.36),(0,0,.81),4,512,340,14)
        for key,m in models.items():
            m.location=(0,0,0)
            m.rotation_euler.z=0
            show([m])
            scene.camera.data.ortho_scale={'kereta':3.72,'bus':5.28,'motor':3.53,'mobil':4.13}[key]
            render('pilih-'+key)

# Stage props live in separate files so the map and the opening view stay small.
def deck(name):
    g=group(name)
    box(g,(0,-1.023,.838),(8.48,3.16,.81),'C38C4D',.13,rad=.4)
    box(g,(0,-1.023,1.224),(8.57,3.257,.212),'FFDC91',.082,rad=.38)
    for i in range(-3,4):
        box(g,(i,-2.606,1.013),(.033,.025,.16),'986130',.009)
    return g

def bag(parent,pos,scale):
    p=group('Bagasi',pos,parent)
    p.scale=(scale,)*3
    box(p,(0,0,1.02),(.529,.168,.4),leather,.058)
    box(p,(0,0,.517),(1.49,.663,1.042),yellow,.140)
    for i in (-1,1):
        box(p,(i*.464,0,.54),(.121,.691,1.028),tan,.042)
        box(p,(i*.464,-.36,.658),(.193,.062,.196),brass,.021)
    box(p,(0,-.346,.513),(.409,.052,.347),'147E7D',.021,(0,-.22,0))
    return p

def porch(inn):
    g=deck('Penginapan' if inn else 'Beranda')
    color='237F73' if inn else 'E9602B'
    box(g,(0,-.823,2.46),(4.05,1.664,2.323),'FFE9B3',.086)
    profile(g,(0,-.83,3.53),[(-2.02,0),(2.02,0),(0,1.02)],1.636,'FFE9B3',.036,X)
    for j in (-1,1):
        box(g,(j*1.12,-.833,4.019),(2.63,2.18,.237),color,.083,(0,j*.435,0))
        for k in range(10):
            cyl(g,(j*1.145,.116-.209*k,4.111),.097,2.55,color,.022,(0,j*.435+pi/2,0),n=10)
        box(g,(j*1.316,-1.688,2.633),(.942,.154,1.037),ivory,.063)
        box(g,(j*1.316,-1.74,2.633),(.786,.151,.886),window,.048)
        box(g,(j*1.316,-1.829,2.633),(.082,.048,.91),ivory,.013)
        box(g,(j*1.316,-1.838,2.633),(.831,.048,.086),ivory,.013)
        box(g,(j*1.316,-1.804,2.072),(1.108,.38,.127),tan,.047)
        box(g,(j*1.861,-1.666,2.448),(.184,.271,2.285),tan,.033)
    box(g,(0,-1.69,2.296),(1.446,.191,2.014),tan,.044)
    box(g,(0,-1.808,2.26),(1.184,.078,1.85),navy,.024)
    door=group('Pintu',(-.584,-1.86,1.355),g)
    box(door,(.584,0,.899),(1.18,.131,1.819),color if inn else '0D978A',.051)
    for h in (.47,1.32): box(door,(.58,-.078,h),(.868,.057,.616),'156E68',.027)
    orb(door,(1.032,-.171,.933),(.11,)*3,brass)
    box(g,(0,-2.19,1.349),(1.63,.79,.096),'AB6C39',.026)
    bag(g,(-2.47,-1.766,1.35),1.09)
    if inn:
        key=group('Kunci',(2.28,-1.978,2.46),g,(0,.53,0))
        pipe(key,[(.464*cos(i*pi/16),0,.544+.477*sin(i*pi/16)) for i in range(32)],.141,'FFAD18',True)
        cyl(key,(0,0,-.579),.112,1.317,'FFAF22',.051)
        for k in (0,1):box(key,(.139,0,-1.144+k*.297),(.459,.197,.132),'FFB62B',.044)
    else:
        cyl(g,(2.51,-1.815,1.637),.42,.62,'D46839',.056)
        cyl(g,(2.51,-1.815,1.907),.484,.186,'F78447',.042)
        for i in (-1,0,1):
            orb(g,(2.51+.273*i,-1.815,2.246),(.157,.21,.557),'429753',(0,.527*i,0))
    return g

def picnic():
    g=deck('Bekal')
    for i in (-1,1):
        for j in (-1,1):box(g,(-.71+1.687*i,-.977+.533*j,1.861),(.23,.27,1.147),tan,.058)
    box(g,(-.71,-.977,2.477),(4.358,1.891,.336),'BC5D2B',.114)
    box(g,(-.71,-.977,2.672),(4.381,1.929,.163),'FFCE77',.057)
    box(g,(-1.99,-.883,3.096),(1.101,.925,.713),'07948C',.119)
    box(g,(-1.99,-.883,3.459),(1.193,1.01,.191),'73CABE',.074)
    cyl(g,(.799,-.877,3.26),.265,.995,'F86441',.082)
    cyl(g,(.799,-.877,3.815),.22,.206,ivory,.04)
    cyl(g,(-.447,-1.029,2.816),.638,.146,ivory,.041,n=32)
    wrapper=group('Bungkus',(-.447,-1.029,3.037),g,(0,0,.275))
    box(wrapper,(0,0,0),(.876,.667,.262),red,.103)
    box(wrapper,(0,0,.078),(.39,.682,.155),yellow,.054)
    for j in range(-3,4):
        for i in (-1,1): box(wrapper,(.455*i,.095*j,0),(.17,.074,.111),red,.025)
    cyl(g,(2.711,-1.166,2.043),.742,1.439,'248952',.119,n=24)
    cyl(g,(2.711,-1.166,2.795),.822,.242,'67BE56',.063,n=24)
    cyl(g,(2.711,-1.166,2.914),.66,.043,'244A40',.016,n=24)
    for k in range(5):
        a=(.22*k-.44)*pi
        cyl(g,(2.711+.741*sin(a),-1.166-.741*cos(a),2.023),.049,1.116,'6DC458',.018)
    return g

def station(terminal):
    g=group('Terminal' if terminal else 'Peron')
    box(g,(0,-2.163,.753),(7.1,1.143,.876),'A97552',.078)
    box(g,(0,-2.16,1.189),(7.239,1.226,.194),'EEE1C8',.061)
    for i in range(14):
        box(g,(-3.25+.50*i,-1.899,1.299),(.467,.154,.04),yellow,.017)
    for i in (-1,1):
        cyl(g,(i*2.766,.122,2.338),.107,2.59,'176E69',.039)
        box(g,(i*2.766,-.386,3.362),(.21,1.852,.157),'176E69',.053)
    box(g,(0,-.296,3.574),(6.53,1.963,.264),'EB6838' if terminal else '158D82',.106)
    box(g,(0,-1.231,3.566),(6.51,.21,.283),'FFDB76',.066)
    if terminal: bag(g,(1.405,-2.364,1.288),.733)
    return g

def yard(motorbike):
    g=deck('Halaman' if motorbike else 'Kebun')
    if motorbike:
        for i in range(-2,3): box(g,(1.436*i,-.041,1.353),(.029,2.42,.026),'D59146',.01)
        bag(g,(-2.683,-.657,1.331),.879)
    else:
        for i in (-1,1):
            for j in range(3):
                for k in range(4):
                    orb(g,(i*(2.48+j*.581),-.061-k*.618,1.523),(.382,.376,.353),'7EB042' if k%2 else '5BA441',n=12)
        belt=group('Sabuk',(0,-1.926,2.592),g)
        box(belt,(0,0,0),(2.32,.115,.178),navy,.048,(0,.449,0))
        box(belt,(.657,-.073,-.316),(.441,.169,.422),red,.047,(0,.449,0))
        box(belt,(.636,-.166,-.3),(.236,.103,.199),ivory,.038,(0,.449,0))
    return g

if 'extras' in args or 'shots' in args:
    props={'rumah':porch(False),'singgah':porch(True),'tujuan':picnic(),'peron':station(False),'terminal':station(True),'halaman':yard(True),'kebun':yard(False)}
    if 'extras' in args:
        for key,obj in props.items(): export_model(key,[obj])
    if 'shots' in args:
        setup_camera((-9.4,-17,10.54),(-.38,0,2.2),12.48,864,754,8)
        for name,obj in props.items():
            members=[world,obj]
            if name=='peron':members.extend([rail,loco,*wagons])
            if name=='terminal':
                m=bus()
                m.location=(0,-1.004,1.211)
                members.extend([crossing(False),m])
            if name in ('halaman','kebun'):
                m=motor() if name=='halaman' else mpv()
                m.location=(0,-1.104,1.344)
                members.append(m)
            show(members)
            render(name)
