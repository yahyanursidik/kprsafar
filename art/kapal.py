"""Passenger ferry, jetty and lighthouse. Ocean surface moves in src/lib/sea.ts."""
from math import sin, cos, pi
from pathlib import Path
from types import SimpleNamespace
import runpy

toy = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("koper.py"))))
group, box, orb, cyl, profile, pipe = toy.group, toy.box, toy.orb, toy.cyl, toy.profile, toy.pipe
blue, aqua, red, ivory = '116494', '36C8D2', 'E7462C', 'FFFCED'
white, navy, gold, wood = 'FFFCF5', toy.navy, toy.yellow, 'CC813D'
surface=.74

def ferry():
    boat=group('Kapal')
    # A raked bow and a squared stern. Each strip shares the same waterline.
    outline=[(-2.46,0),(-2.18,.337),(-1.739,.631),(-1.208,.785),
             (1.771,.785),(1.957,.704),(2.014,.543)]
    outline+=[(x,-y) for x,y in outline[:0:-1]]
    def hull(bottom,top,c):
        vertices=[]
        for z,w,d in [bottom,top]:
            vertices.extend((x*w,y*d,z) for x,y in outline)
        n=len(outline)
        faces=[(i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n)]
        faces+=[tuple(range(n)),tuple(reversed(range(n,n*2)))]
        toy.mesh(boat,vertices,faces,c,(0,0,0),bevel=.026)
    hull((-.242,.832,.851),(.221,.949,.96),red)
    hull((.206,.946,.96),(.569,1,1),blue)
    profile(boat,(0,0,.585),outline,.087,ivory,.033)
    box(boat,(.061,0,.883),(3.235,1.29,.584),ivory,.088,rad=.227)
    box(boat,(.054,0,1.193),(3.51,1.461,.111),blue,.045,rad=.256)
    box(boat,(-.403,0,1.439),(2.484,1.151,.499),ivory,.062,rad=.181)
    box(boat,(-.428,0,1.7),(2.712,1.389,.115),red,.048,rad=.248)
    for j in [-1,0,1]:
        box(boat,(-1.651,j*.313,1.463),(.05,.258,.226),navy,.023)
    # Shallow steps are visible from either side. A marker climbs them in the lesson.
    for side in (-1,1):
        for j in range(8):
            x=-1.2+j*.27
            box(boat,(x,side*.645,.92),(.196,.056,.235),navy,.027)
        for i in range(5):
            box(boat,(-1.305+.318*i,side*.571,1.467),(.236,.065,.224),navy,.03)
        for i in range(7):
            cyl(boat,(-1.129+i*.427,side*.782,.408),.078,.029,ivory,.012,toy.X)
        for i in range(6):
            box(boat,(1.555-i*.129,side*.771,.664+i*.098),(.166,.222,.071),wood,.025)
        pipe(boat,[(1.616,side*.849,.679),(1.616,side*.849,.899),(.877,side*.849,1.462),(.877,side*.849,1.152)],.026,ivory)
        for x in [-1.058,.444]:
            pts=[(x+.144*cos(a*pi/16),side*.716,.888+.144*sin(a*pi/16)) for a in range(32)]
            pipe(boat,pts,.047,red,True)
            for j in range(0,32,8):
                pipe(boat,[pts[(j+i)%32] for i in [-1,0,1]],.05,ivory)
        orb(boat,(.487,side*.606,1.434),(.355,.152,.149),'FF8D19')
        for x in (.313,.643):box(boat,(x,side*.718,1.448),(.059,.078,.222),ivory,.02)
        # Deck rails follow the bow, leaving a gangway aft.
        rail=[(-2.352,0,.842),(-2.12,.302*side,.842),(-1.707,.574*side,.842),(-1.2,.71*side,.842)]
        pipe(boat,rail,.025,ivory)
        for x,y,z in rail[1:]:cyl(boat,(x,y,.729),.019,.222,ivory,.008)
    cyl(boat,(-2.352,0,.729),.021,.222,ivory)
    for x in [.13,.59]:
        for z,r,h,c in [(1.823,.194,.168,blue),(2.025,.191,.287,red),(2.199,.213,.119,navy)]:
            cyl(boat,(x+(z-1.791)*.18,0,z),r,h,c,.024,(0,.18,0))
    cyl(boat,(-1.014,0,2.048),.039,.687,navy)
    orb(boat,(-1.014,0,2.402),(.068,)*3,gold)
    flag=group('Bendera',(-1.014,0,2.279),boat)
    for i,c in enumerate([red,white]):box(flag,(.297,0,-i*.168),(.577,.065,.175),c,.023)
    return boat

def port():
    g=group('Pelabuhan')
    box(g,(0,0,.381),(9.4,5.37,.526),'189DBA',.089,rad=.644)
    # Breakwater island and striped working light
    tower=group('Mercusuar',(-3.263,1.171,surface),g)
    orb(tower,(0,0,0),(1.347,1.127,.38),'FFCD71',n=24)
    orb(tower,(0,0,.197),(1.155,.927,.279),'85C644',n=20)
    for i in range(9):
        a=pi+i*.42
        orb(tower,(1.154*cos(a),.927*sin(a),.128),(.296,.211,.231),['E5CB9D','B99069','F7E7BB'][i%3],n=10)
    for i,c in enumerate([ivory,red,ivory,red,ivory]):
        cyl(tower,(0,0,.621+.369*i),.507-.031*i,.382,c,.026,n=24)
    box(tower,(0,-.472,.696),(.331,.122,.59),navy,.052)
    cyl(tower,(-.074,-.545,.671),.032,.04,gold,.009,toy.X)
    cyl(tower,(0,0,2.272),.58,.138,navy,.048)
    cyl(tower,(0,0,2.537),.399,.459,'FFCF51',.041)
    for i in range(8):
        a=i*pi/4
        cyl(tower,(.427*cos(a),.427*sin(a),2.524),.031,.493,navy)
    cyl(tower,(0,0,2.823),.541,.147,red,.04)
    orb(tower,(0,0,2.877),(.486,.486,.274),red)
    cyl(tower,(0,0,3.139),.039,.334,navy)
    orb(tower,(0,0,3.296),(.083,)*3,gold)
    light=group('LampuSuar',(0,0,2.555),tower)
    orb(light,(0,-.402,0),(.113,.078,.136),'FFFBDD')
    # A planked quay runs parallel to the moored vessel.
    for i in range(17):
        box(g,(-.223+.281*i,1.39,1.068),(.277,2.09,.273),'EBB268' if i%2 else 'D9984F',.037)
    box(g,(2.018,1.294,.827),(4.619,1.704,.49),wood,.073,rad=.21)
    for i in range(5):
        x=-.127+i*1.107
        cyl(g,(x,.39,.991),.097,.939,toy.tan,.022)
        cyl(g,(x,.39,1.445),.105,.093,gold,.023)
        if i==4:continue
        pipe(g,[(x+j*.1107,.366,1.354-.121*sin(j*pi/10)) for j in range(11)],.024,ivory)
    house=group('TerminalLaut',(2.978,1.533,1.189),g)
    profile(house,(0,0,0),[(-1,0),(1,0),(1,1.104),(0,1.776),(-1,1.104)],1.25,ivory,.056,toy.X)
    for side in [-1,1]:
        box(house,(side*.562,0,1.459),(1.412,1.583,.221),red,.061,(0,.606*side,0))
        box(house,(side*.604,-.64,.671),(.409,.069,.529),blue,.03)
        box(house,(side*.604,-.676,.671),(.052,.027,.529),ivory,.012)
    box(house,(0,-.638,.469),(.481,.084,.944),navy,.036)
    cyl(house,(0,-.626,1.266),.186,.065,gold,.02,toy.X)
    cyl(house,(0,-.665,1.266),.132,.029,blue,.01,toy.X)
    for x,z,c in [(.271,1.508,'29A298'),(1.083,1.508,'FE8322'),(.774,2.069,blue)]:
        box(g,(x,1.24,z),(.79,.848,.56),c,.061)
        for j in [-1,1]:box(g,(x+.219*j,1.24,z),(.078,.866,.576),ivory,.014)
    buoy=group('PelampungLaut',(3.777,-1.951,surface),g)
    for z,r,h,c in [(.04,.224,.268,red),(.248,.145,.288,ivory),(.423,.154,.158,red)]:
        cyl(buoy,(0,0,z),r,h,c,.037)
    return g

boat=ferry()
pier=port()
toy.export_model('kapal',[boat])
toy.export_model('pelabuhan',[pier])
toy.setup_camera((-5.62,-11,5.043),(-.213,0,1.104),5.073,512,340,16)
toy.show([boat])
toy.render('pilih-kapal')
ocean=group('Laut')
box(ocean,(0,0,.632),(9.405,5.367,.216),'33BFCE',.084,rad=.638)
for i in range(7):
    for j in range(6):
        x,y=-3.948+j*1.429+.335*sin(i*4+j*2),-2.265+i*.704
        orb(ocean,(x,y,surface),(.231+.1*sin(7*j+i),.048,.046),'97E9E4')
cam=toy.scene.camera
cam.location=(-9.4,-17,10.54)
cam.rotation_euler=(toy.Vector((-.38,0,2.2))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=12.48
toy.scene.render.resolution_x=1120
toy.scene.render.resolution_y=977
toy.scene.cycles.samples=12
toy.show([toy.world,boat,pier,ocean])
for obj in toy.land.children_recursive:obj.hide_render=True
boat.scale=(.935,)*3
boat.location=(1.626,-.641,surface)
toy.render('pelabuhan')
boat.location=(-.811,-1.197,surface)
boat.rotation_euler=(.035,.041,.106)
for j in range(2):
    for i in range(13):
        x=.87+i*.201
        orb(ocean,(x,-1.197+(2*j-1)*(.527+.035*i)+.129*sin(i*.783),surface+.036),(.245,.078,.079),'EAFFFD' if i%3 else 'ABF8F0')
toy.render('kapal')
