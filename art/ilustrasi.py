"""Render small standalone objects in the suitcase's materials and lighting."""
from math import cos, sin, pi
from pathlib import Path
from types import SimpleNamespace
import runpy
import bpy
from mathutils import Vector

toy = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("koper.py"))))
group, box, cyl, orb, pipe = toy.group, toy.box, toy.cyl, toy.orb, toy.pipe
ivory, navy, tan, yellow, red = toy.ivory, toy.navy, toy.tan, toy.yellow, toy.red
teal, mint, coral = '138579', '4FC5B1', 'F4613D'
scene = toy.scene
toy.setup_camera((-3,-10,4),(0,0,0),4,360,256,12)

def poses(name, model, t):
    """Animate the moving parts of the 3D model, keeping the camera stationary."""
    pulse = sin(t*pi)
    wave = sin(2*t*pi)*pulse
    close = 1-min(1,t/.67)
    def part(id):
        return next(obj for obj in model.children_recursive if obj.name.split('.')[0]==id)

    if name in ['tepi','batas']:
        for foot in model.children:
            if not foot.name.startswith('Jejak'): continue
            u = min(1,max(0,t*2.15-(.95 if foot.location.y>0 else 0)))
            foot.location.z += .293*sin(u*pi)
            foot.location.x -= (.52 if name=='tepi' else -.625)*(1-u)
            foot.rotation_euler.y -= .4*sin(2*u*pi)
    elif name in ['rak','lorong']:
        bag = part('Bagasi')
        if name=='rak':
            lift = .5-.5*cos(pi*min(t/.72,1))
            bag.location.z -= 2.045*(1-lift)-.072*sin(lift*pi)
            bag.location.y -= 1.039*sin(pi*min(1,(t+.1)*.91))
            bag.rotation_euler.y += .21*wave
        else:
            bag.rotation_euler.z += .32*wave
            bag.location.x += .176*wave
    elif name in ['sampah','meja']:
        paper=part('Bungkus')
        paper.rotation_euler.z += pi*2*t if name=='sampah' else wave*.61
        paper.rotation_euler.y += wave*.39
        paper.location.z += pulse*(.87 if name=='sampah' else .19)
        if name=='sampah':
            paper.location.x -= .48*(1-t)
            paper.location.z -= max(0,t-.77)*3.27
    elif name in ['sabuk','gesper','helm','pelampung']:
        if name=='helm': model.rotation_euler.z += .38*wave
        buckle=part('Kancing')
        buckle.location.x -= (.216 if name=='sabuk' else .093 if name=='helm' else .478)*close
        buckle.location.z += (.26 if name=='sabuk' else .08 if name=='helm' else .14)*close
        buckle.rotation_euler.x += .62*close
        if t > .66: model.scale *= 1+.052*sin(pi*(t-.66)/.34)
    elif name == 'keluar':
        part('Pintu').rotation_euler.z=-.055-1.102*(.5-.5*cos(t*pi))
    elif name == 'singgah':
        model.rotation_euler.y += .57*wave
        model.rotation_euler.z += .4*pulse
    elif name == 'pulang':
        model.rotation_euler.z += .62*wave
    else:
        model.rotation_euler.z += .79*wave
        model.rotation_euler.y += .156*wave
        model.location.z += pulse*(.198 if name=='topi' else .054)

def animate(name,model):
    if name in ['bukit','tujuan','dek']: return
    transforms=[(o,o.matrix_basis.copy()) for o in [model,*model.children_recursive]]
    scene.render.resolution_x,scene.render.resolution_y=180,128
    scene.cycles.samples=5
    cam=scene.camera.data
    cam.ortho_scale*={'sampah':1.56,'singgah':1.29}.get(name,1.07)
    if name=='sampah': scene.camera.location.z+=.46
    for frame in range(16):
        poses(name,model,frame/15)
        toy.render(f'gerak-{name}-{frame}')
        for ob,matrix in transforms: ob.matrix_basis=matrix
    scene.render.resolution_x,scene.render.resolution_y=360,256
    scene.cycles.samples=12

def picture(name, model, view=(-3,-10,3.7)):
    """Fit visible objects to a common frame, keeping room for the button label."""
    if len(toy.args)>1 and name not in toy.args[1:]: return
    toy.show([model])
    bpy.context.view_layer.update()
    camera = scene.camera
    direction = Vector(view).normalized()
    rotation = (-direction).to_track_quat('-Z','Y')
    camera.rotation_euler = rotation.to_euler()
    deps = bpy.context.evaluated_depsgraph_get()
    points = []
    for ob in scene.objects:
        if ob.type not in ('MESH','CURVE') or ob.hide_render:
            continue
        item = ob.evaluated_get(deps)
        transform = rotation.inverted().to_matrix().to_4x4() @ item.matrix_world
        mesh = item.to_mesh()
        points.extend(transform @ v.co for v in mesh.vertices)
        item.to_mesh_clear()
    lo = Vector(tuple(min(p[i] for p in points) for i in range(3)))
    hi = Vector(tuple(max(p[i] for p in points) for i in range(3)))
    camera.location = rotation @ ((lo+hi)*.5) + direction*14
    camera.data.ortho_scale = max(hi.x-lo.x,(hi.y-lo.y)*360/256) * 1.08
    if 'gerak' not in toy.args or name in ('gesper','bantal','jas','pelampung','dek'):
        toy.render('ikon-'+name)
    if 'gerak' in toy.args:
        animate(name, model)

def seat(g,x,y,z,s):
    chair=group('Kursi',(x,y,z),g)
    chair.scale=(s,)*3
    box(chair,(0,.065,.41),(1.32,.43,1.78),teal,.19)
    box(chair,(0,-.055,.5),(1.089,.369,1.36),mint,.15)
    box(chair,(0,-.028,1.43),(.89,.421,.442),teal,.125)
    box(chair,(0,-.38,-.31),(1.35,1.021,.401),teal,.15)
    box(chair,(0,-.42,-.185),(1.132,.805,.227),mint,.106)
    return chair

def platform(at_edge):
    g=group('Peron')
    box(g,(-.44,0,0),(2.87,2.21,.37),'BD895C',.075)
    box(g,(-.44,0,.193),(2.93,2.23,.19),'F7DFB2',.062)
    for y in (-.58,0,.58):
        box(g,(-.44,y,.289),(2.86,.024,.012),'CCAA84',.002)
    box(g,(.005,0,.307),(.247,2.225,.056),'F4A000',.02)
    for i in range(8):
        box(g,(.005,i*.26-.91,.344),(.117,.113,.031),'FFCB28',.012)
    box(g,(1.49,0,-.09),(1.03,2.165,.2),'75563E',.044)
    for i in range(6):
        box(g,(1.49,i*.383-.956,.027),(.98,.173,.114),'BC8452',.025)
    for x in (1.207,1.767):
        box(g,(x,0,.149),(.119,2.18,.147),navy,.023)
    for side in (-1,1):
        foot=group('Jejak',(.541 if at_edge else -.94,.396*side,.30),g,(0,0,.104*side))
        orb(foot,(.143,0,.019),(.301,.204,.059),navy)
        orb(foot,(-.259,0,.019),(.129,.16,.059),navy)
    return g

def coach(aisle):
    g=group('BagasiBus')
    box(g,(0,0,0),(3.58,1.43,.21),navy,.054)
    for x in (-1.16,1.16):
        seat(g,x,.144,.577,.829)
        box(g,(x,.481,1.11),(.109,.172,1.939),navy,.039)
    box(g,(0,.177,2.067),(3.67,1.141,.21),'C65D27',.079)
    box(g,(0,-.395,2.11),(3.69,.135,.181),coral,.043)
    box(g,(0,.64,2.697),(3.622,.145,1.176),'F4D5A0',.055)
    box(g,(0,.12,3.28),(3.71,1.256,.193),coral,.061)
    for x in (-1.754,1.754):
        box(g,(x,.137,2.675),(.133,1.03,1.123),'DA7537',.04)
    toy.bag(g,(0,-.415,.129) if aisle else (0,.03,2.178),.805)
    return g

def picnic(bin_only):
    g=group('Bekal')
    if bin_only:
        cyl(g,(0,0,.763),.747,1.454,'22874E',.109,n=32)
        cyl(g,(0,0,1.47),.841,.25,'62B647',.079,n=32)
        cyl(g,(0,0,1.599),.674,.037,'163F37',.01,n=32)
        for i in range(12):
            u=i*pi/6
            cyl(g,(.735*cos(u),.735*sin(u),.741),.052,1.058,'6CC64A',.017)
    else:
        for x in (-1.035,1.035):
            for y in (-.522,.522):
                box(g,(x,y,.589),(.236,.226,1.138),tan,.047)
        box(g,(0,0,1.169),(2.633,1.545,.272),'BD5D2B',.082)
        box(g,(0,0,1.324),(2.673,1.601,.147),'FFBD5E',.063)
        box(g,(-.742,.046,1.68),(.756,.718,.586),teal,.093)
        box(g,(-.742,.046,1.959),(.815,.788,.137),mint,.053)
    wrapper=group('Bungkus',(0,0,1.769) if bin_only else (.456,-.085,1.544),g,(0,-.375 if bin_only else 0,.102))
    box(wrapper,(0,0,0),(.884,.661,.252),red,.095)
    box(wrapper,(0,0,.012),(.397,.7,.259),yellow,.048)
    for x in (-.484,.484):
        box(wrapper,(x,0,0),(.155,.685,.084),coral,.025)
    return g

picture('tepi',platform(True),(-.9,-2,10))
picture('batas',platform(False),(-.9,-2,10))
picture('rak',coach(False),(-1.7,-11,2.35))
picture('lorong',coach(True),(-1.7,-11,2.35))
picture('meja',picnic(False))
picture('sampah',picnic(True))

g=group('Sabuk')
seat(g,0,0,0,1)
box(g,(0,-.31,.541),(.205,.113,1.758),navy,.035,(0,-.76,0))
box(g,(.008,-.385,-.018),(1.31,.134,.154),navy,.04)
catch=group('Kancing',(.379,-.429,.168),g,(0,-.76,0))
box(catch,(0,0,0),(.386,.137,.435),red,.043)
box(catch,(0,-.073,0),(.233,.055,.216),ivory,.025)
picture('sabuk',g,(-3,-12,2.6))

g=group('Topi')
cap=orb(g,(0,0,.21),(1.025,.962,.967),'2182BC',n=36)
for v in cap.data.vertices:
    v.co.z=max(-.213,v.co.z)
box(g,(0,0,.035),(2.064,1.955,.374),'2073A1',.091,rad=.952)
orb(g,(-.579,-.584,.028),(1.139,.928,.11),'F68A2F',n=32)
for a in (-2.32,-1.07,-.019):
    pipe(g,[(1.023*cos(a)*sin(i*pi/32),.966*sin(a)*sin(i*pi/32),.219+.97*cos(i*pi/32)) for i in range(17)],.018,'60A9C9')
cyl(g,(0,0,1.155),.116,.117,'F49829',.033)
picture('topi',g,(1,-10,4))

g=toy.motor()
helm=next(o for o in g.children if o.name.startswith('Helm'))
helm.parent=None
helm.location=(0,0,0)
for ob in helm.children:
    if ob.name.startswith('Gesper'):
        ob.parent=g
    elif ob.type=='MESH':
        for v in ob.data.vertices:
            v.co.z=max(-.066-ob.location.z,v.co.z)
pipe(helm,[(-.195,-.226,-.028),(-.15,-.213,-.237),(.073,-.216,-.237),(.161,-.222,-.028)],.032,navy)
clasp=group('Kancing',(-.038,-.223,-.235),helm)
box(clasp,(0,0,0),(.136,.094,.101),red,.024)
box(clasp,(0,-.051,0),(.066,.015,.046),ivory,.006)
picture('helm',helm,(-8,-10,3.4))

# Small landmarks used in the prayer list, travel map and sequence exercise.
g=group('KoperKecil')
toy.bag(g,(0,0,0),1)
picture('safar',g)

g=group('PintuKeluar')
box(g,(-.26,0,1.16),(1.655,.24,2.398),'B55D30',.074)
box(g,(-.26,-.151,1.11),(1.383,.166,2.224),navy,.053)
door=group('Pintu',(-.955,-.196,0),g,(0,0,-1.157))
box(door,(.681,0,1.1),(1.36,.167,2.20),'179583',.049)
for z in (.557,1.599):
    box(door,(.668,-.098,z),(.96,.05,.783),teal,.04)
orb(door,(1.15,-.17,1.06),(.123,)*3,yellow)
toy.profile(g,(.588,-.566,1.137),[(-.942,.176),(.113,.176),(.113,.555),(.902,0),(.113,-.555),(.113,-.176),(-.942,-.176)],.192,yellow,.046,toy.X)
picture('keluar',g,(2.9,-11,2.2))

g=group('Singgah')
key=group('Kunci',parent=g,rot=(0,.92,0))
pipe(key,[(.538*cos(i*pi/16),0,.605+.536*sin(i*pi/16)) for i in range(32)],.165,'F6A411',True)
cyl(key,(0,0,-.778),.143,1.578,'F6A411',.043)
for k in (0,1):
    box(key,(.176,0,-1.37+k*.365),(.582,.249,.227),'F6A411',.055)
tag=group('Gantungan',(.96,-.056,-.245),g,(0,-.23,0))
box(tag,(0,0,0),(.66,.253,.919),teal,.103)
pipe(g,[(.765+.197*cos(i*pi/16),-.077+.199*sin(i*pi/16),.352+.327*sin(i*pi/16)) for i in range(32)],.046,navy,True)
picture('singgah',g,(-1,-12,2))

g=group('Pulang')
toy.house(0,0,0,1,0)
home=next(o for o in toy.land.children if o.name.startswith('Rumah') and o.location.length<.001)
home.parent=g
picture('pulang',g,(-5,-11,3.72))

g=group('Bukit')
for x,y,h,c in [(-.44,.15,1.24,'287B5A'),(.37,0,.92,'38A36B'),(-.214,-.49,.491,'92C741')]:
    hill=orb(g,(x,y,0),(.885,.588,h),c,n=32)
    for v in hill.data.vertices:
        v.co.z=max(-.15,v.co.z)
        v.co.x*=1-.64*v.co.z/h
for x,y,h in [(.683,-.515,.79),(.927,-.571,.556)]:
    cyl(g,(x,y,.111),.047,.442,tan)
    orb(g,(x,y,h*.692),(.191,.196,.46*h),'76B937')
orb(g,(.266,.324,1.125),(.271,.271,.271),yellow)
picture('bukit',g,(0,-10,2.6))

g=group('Tujuan')
orb(g,(0,0,.068),(.747,.478,.212),'71B448',n=20)
cyl(g,(-.308,0,.964),.072,1.652,navy,.023)
orb(g,(-.308,0,1.834),(.122,)*3,yellow)
toy.profile(g,(-.24,0,1.349),[(0,-.343),(1.241,.021),(0,.367)],.127,coral,.039,toy.X)
picture('tujuan',g)


# The aircraft has a lap buckle. The neck pillow is the alternate choice.
g=group('Peluk')
path=[(.864*cos(a),.84*sin(a),.36) for a in [-.92+i*4.98/48 for i in range(49)]]
pipe(g,path,.371,'338DBF')
for point in (path[0],path[-1]): orb(g,point,(.369,)*3,'338DBF',n=24)
pipe(g,[(.87*x,.87*y,.714) for x,y,z in path],.025,'72D6DC')
picture('bantal',g,(-3,-10,8))

g=group('Pangkuan')
chair=seat(g,0,0,0,1)
for side in (-1,1):
    box(chair,(side*.748,-.329,.112),(.21,.932,.193),'344D62',.075)
    box(g,(side*.384,-.47,.137),(.594,.294,.097),navy,.027,(0,.264*side,0))
box(g,(.136,-.47,.213),(.44,.243,.078),'BACDD4',.023)
clasp=group('Kancing',(-.052,-.49,.239),g)
box(clasp,(0,0,0),(.381,.34,.176),red,.043)
box(clasp,(0,-.075,.069),(.242,.30,.121),ivory,.032)
picture('gesper',g,(-1.6,-11,6.2))

# The two boarding choices have different silhouettes even in greyscale.
g=group('JaketPelampung')
box(g,(0,.045,.035),(1.585,.29,1.651),'D74513',.126)
for side in [-1,1]:
    outline=[(.031,-.86),(.95,-.86),(.89,.1),(.74,.29),(.74,.94),(.373,.994),(.28,.568),(.031,.263)]
    toy.profile(g,(0,-.16,0),[(x*side,z) for x,z in outline],.433,'FF6519',.119,toy.X)
    box(g,(.535*side,-.374,.604),(.284,.063,.315),'FFF6B9',.03)
    box(g,(.496*side,-.377,.28),(.38,.057,.074),yellow,.021)
    box(g,(.48*side,-.378,-.517),(.36,.046,.146),ivory,.019)
    for z in [.014,-.31]:box(g,(side*.585,-.406,z),(.672,.081,.159),navy,.034)
clasp=group('Kancing',(0,-.491,0),g)
for z in [.014,-.31]:
    box(clasp,(0,0,z),(.573,.134,.22),navy,.04)
    box(clasp,(0,-.07,z),(.225,.071,.15),'8C9DA3',.027)
    box(clasp,(.018,-.108,z),(.091,.021,.066),ivory,.01)
picture('pelampung',g,(-2,-11,2.9))

g=group('JasHujan')
blue='118BCC'
orb(g,(0,.047,.714),(.593,.423,.581),blue,n=24)
orb(g,(0,-.114,.732),(.486,.418,.422),navy,n=24)
toy.profile(g,(0,0,0),[(-.528,.487),(.528,.487),(.725,-1.008),(-.725,-1.008)],.491,blue,.12,toy.X)
for side in [-1,1]:
    box(g,(.787*side,0,-.088),(.439,.5,1.308),blue,.162,(0,-.482*side,0))
    box(g,(1.039*side,0,-.57),(.45,.499,.17),yellow,.069,(0,-.482*side,0))
    box(g,(.361*side,-.252,-.49),(.365,.104,.391),'28ABDF',.05)
    box(g,(.361*side,-.291,-.348),(.371,.071,.082),yellow,.034)
box(g,(0,-.246,-.25),(.059,.034,1.457),ivory,.016)
for i in range(4): cyl(g,(.02,-.29,.271-.313*i),.049,.051,yellow,.013,toy.X)
picture('jas',g,(-2,-11,2.7))

g=group('TanggaDek')
for i in range(5):
    box(g,(-.79+.39*i,0,.138*i),(.446,1.07,.246+.276*i),ivory,.056)
    box(g,(-.79+.39*i,0,.124+.276*i),(.429,1.121,.099),'DF8A3D',.041)
for i in [0,2,4]:
    cyl(g,(-.79+.39*i,.481,.482+.276*i),.044,.776,navy)
pipe(g,[(-.94,.481,.764),(.934,.481,2.08)],.067,red)
picture('dek',g,(-5,-10,4.6))
