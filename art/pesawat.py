"""A painted twin-engine passenger jet with a separate airfield. Run in Blender after koper.py."""
from math import sin, cos, pi
from pathlib import Path
from types import SimpleNamespace
import runpy

toy = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("koper.py"))))
group, box, orb, cyl, profile = toy.group, toy.box, toy.orb, toy.cyl, toy.profile
blue, aqua, red, ivory = '1489B9', '36C8D2', 'ED4F2E', 'FFFCED'
silver, navy, gold = 'C1D9E2', toy.navy, toy.yellow

def aircraft():
    craft=group('Pesawat')
    # A single-aisle airliner. Round radome, constant cabin section, raised tail cone.
    stations=[(-3.14,.015,.945),(-3.102,.161,.952),(-3.025,.251,.966),
              (-2.86,.342,1.00),(-2.714,.41,1.044),(-2.506,.477,1.092),
              (-2.294,.521,1.104),(-2.043,.529,1.108),(1.496,.529,1.108),
              (1.843,.496,1.135),(2.104,.428,1.184),(2.557,.27,1.269),
              (2.988,.114,1.38),(3.118,.064,1.394)]
    def skin(start,end,c,steps=18):
        vs=[]
        for x,rad,z in stations:
            for i in range(steps+1):
                a=start+(end-start)*i/steps
                vs.append((x,rad*cos(a),z+rad*sin(a)))
        fs=[(n,n+1,n+steps+2,n+steps+1) for n in range(len(vs)-steps-1) if n%(steps+1)!=steps]
        toy.mesh(craft,vs,fs,c,(0,0,0),smooth=True)
    skin(-.242,pi+.242,ivory,30)
    skin(pi+.242,pi+.36,aqua,3)
    skin(pi+.36,2*pi-.36,blue)
    skin(2*pi-.36,2*pi-.242,aqua,3)
    orb(craft,(-3.139,0,.945),(.009,.022,.02),ivory)
    orb(craft,(3.112,0,1.394),(.037,.066,.066),blue)
    for side in (-1,1):
        # The front windscreens meet above the nose then wrap past the flight deck.
        panes=[]
        for x,rad,z,start,end in [
            (-2.847,.349,1.004,1.18,1.52),(-2.788,.376,1.022,.849,1.52),
            (-2.714,.41,1.044,.57,1.52),(-2.662,.427,1.056,.499,1.30),
            (-2.61,.444,1.068,.421,1.106),(-2.506,.477,1.092,.313,.914),
            (-2.294,.521,1.104,.306,.687)]:
            for i in range(9):
                a=start+(end-start)*i/8
                panes.append((x,side*(rad+.019)*cos(a),z+(rad+.019)*sin(a)))
        faces=[(i,i+1,i+10,i+9) for i in range(len(panes)-9) if i%9!=8]
        toy.mesh(craft,panes,faces if side>0 else [q[::-1] for q in faces],navy,(0,0,0),smooth=True)
        for x in (-2.046,1.606):
            for y,w,h,c in [(.504,.282,.625,'98B5C4'),(.51,.23,.56,ivory)]:
                box(craft,(x,side*y,1.145),(w,.054,h),c,.025)
            box(craft,(x,side*.545,1.246),(.098,.026,.115),navy,.012)
            box(craft,(x,side*.545,1.107),(.084,.027,.022),red,.008)
        for j in range(13):
            x=-1.72+.249*j
            box(craft,(x,side*.504,1.225),(.139,.087,.183),navy,.042)
            box(craft,(x,side*.546,1.267),(.08,.013,.023),'72BBC7',.006)
        wing=group('Sayap',(0,0,.815),craft,(side*.086,0,0))
        def wingSurface(parent,at,outline,h,c,b):
            profile(parent,at,[(x,y*side) for x,y in outline],h,c,b)
        wingSurface(wing,(0,0,0),[(-.81,.19),(.952,2.954),(1.157,3.089),(1.536,3.091),(.921,.25)],.124,'DAEDF3',.052)
        wingSurface(wing,(0,0,.061),[(-.53,.51),(1.055,2.99),(1.193,3.035),(-.276,.51)],.022,aqua,.009)
        tip=group('Pointe',(0,3.034*side,0),wing,(-side*.318,0,0))
        profile(tip,(0,0,0),[(.987,0),(1.433,.46),(1.59,.483),(1.526,-.039)],.098,red,.028,toy.X)
        orb(wing,(1.052,side*3.005,.038),(.054,.058,.053),gold)
        wingSurface(craft,(0,0,1.336),[(1.928,.095),(2.741,1.214),(3.037,1.214),(2.696,.025)],.117,blue,.053)
        # Two underslung turbofans with a silver lip, recessed fan blades and pylons.
        engine=group('MotorJet',(-.628,side*1.307,.535),craft)
        profile(engine,(0,0,0),[(-.249,.192),(.676,.48),(.896,.412),(.27,.118)],.144,blue,.039,toy.X)
        cyl(engine,(.385,0,0),.256,.465,'687887',.066,toy.Y,24)
        cyl(engine,(.597,0,0),.193,.1,navy,.027,toy.Y,24)
        cyl(engine,(0,0,0),.361,.903,blue,.103,toy.Y,32)
        cyl(engine,(-.418,0,0),.362,.151,silver,.045,toy.Y,32)
        cyl(engine,(-.487,0,0),.292,.03,'152D3D',.014,toy.Y,32)
        fan=group('Kipas',(-.505,0,0),engine)
        for i in range(10):
            a=i*.2*pi
            box(fan,(0,.164*sin(a),.164*cos(a)),(.021,.047,.201),'567382',.009,(-a-.31,0,0))
        orb(fan,(-.012,0,0),(.068,.093,.093),silver)
    profile(craft,(0,0,0),[(1.407,1.499),(1.982,1.758),(2.624,2.68),(2.991,2.68),(2.764,1.325)],.168,blue,.052,toy.X)
    for side in (-1,1):
        profile(craft,(0,side*.087,0),[(1.925,1.661),(2.801,2.322),(2.854,2.589),(2.682,2.581)],.024,aqua,.011,toy.X)
        profile(craft,(0,side*.088,0),[(1.952,1.603),(2.839,2.044),(2.864,2.263),(2.343,1.91)],.024,ivory,.011,toy.X)
    profile(craft,(0,0,0),[(2.539,2.558),(2.628,2.706),(3.005,2.706),(2.983,2.558)],.185,red,.032,toy.X)
    gear=group('RodaTarik',parent=craft)
    for x,gap,r in [(-2.034,.108,.146),(.452,.632,.183)]:
        for side in (-1,1):cyl(gear,(x,gap*side,.464),.05,.602,navy,.017)
        toy.wheels(gear,x,r,r,gap)
    return craft,gear

def airfield():
    g=group('Bandara')
    box(g,(0,-1.24,.669),(8.8,1.946,.995),'C48640',.113,rad=.32)
    box(g,(0,-1.24,1.12),(8.98,2.047,.206),'556375',.067,rad=.25)
    for i in range(-5,6):
        box(g,(.588*i,-1.24,1.226),(.307,.062,.014),ivory,.004)
    for side in (-1,1):
        box(g,(0,-1.24+.827*side,1.228),(8.473,.046,.016),gold,.005)
        for i in range(-2,3):
            box(g,(3.704*side,-1.24+.235*i,1.227),(.53,.123,.015),ivory,.005)
        for i in range(-5,6):
            cyl(g,(i*.762,-1.24+.922*side,1.233),.043,.043,'FFE8A1',.013)
    tower=group('Menara',(3.49,.213,1.028),g)
    cyl(tower,(0,0,.76),.27,1.615,ivory,.051)
    for i in range(2):
        cyl(tower,(0,0,.323+.574*i),.282,.211,red,.02)
    cyl(tower,(0,0,1.56),.529,.138,navy,.049)
    cyl(tower,(0,0,1.824),.478,.475,'146C83',.035,n=10)
    for i in range(10):
        a=i*pi/5
        cyl(tower,(.48*cos(a),.48*sin(a),1.819),.033,.476,ivory)
    cyl(tower,(0,0,2.088),.552,.131,red,.041)
    cyl(tower,(0,0,2.291),.038,.33,navy)
    orb(tower,(0,0,2.481),(.096,)*3,red)
    cyl(g,(-3.239,-.032,1.996),.043,1.864,navy)
    flag=group('KantongAngin',(-3.239,-.032,2.873),g)
    for i in range(5):
        cyl(flag,(i*.172,0,-.041*i),.191-.019*i,.187,red if not i%2 else ivory,.019,(0,pi/2+.23,0))
    return g

craft,gear=aircraft()
ground=airfield()
toy.export_model('pesawat',[craft])
toy.export_model('bandara',[ground])
toy.setup_camera((-8.8,-10,4.97),(0,0,1.364),6.89,512,340,16)
toy.show([craft])
craft.rotation_euler.y=.092
for obj in gear.children_recursive: obj.hide_render=True
toy.render('pilih-pesawat')
cam=toy.scene.camera
cam.location=(-9.4,-17,10.54)
cam.rotation_euler=(toy.Vector((-.38,0,2.2))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=12.48
toy.scene.render.resolution_x=1120
toy.scene.render.resolution_y=977
toy.scene.cycles.samples=12
toy.show([toy.world,craft,ground])
for tree in toy.land.children:
    if tree.name.startswith('Pohon') and tree.location.y<0:
        for obj in tree.children_recursive: obj.hide_render=True
craft.scale=(.773,)*3
for obj in gear.children_recursive: obj.hide_render=True
craft.rotation_euler=(-.136,.243,.158)
craft.location=(-.455,-1.44,3.245)
toy.render('pesawat')
for obj in gear.children_recursive: obj.hide_render=False
craft.location=(.24,-1.24,1.234)
craft.rotation_euler=(0,0,0)
toy.render('bandara')
