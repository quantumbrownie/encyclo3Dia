def later(g):
    globals().update({k:v for k,v in g.items() if not k.startswith('__')})
    import numpy as np
    def L(m,*a): ev(m&land,*a,own=0) if len(a)<3 else ev(m&land,a[0],a[1],a[2],0)
    def G(m,y0,y1=None,seed=None): ev(m&land,y0,y1,seed,2)
    own=np.zeros(land.shape,np.uint8);tt=np.full(land.shape,-9999.)
    for m,yy,o in EV:
        u=m&(yy>=tt)&(yy<=390);own[u]=o;tt[u]=yy[u]
    now=(own==1)&land;base=(core&land)|now
    west=((lon<19.3)&(lat>35.4))|((lon<19)&(lat<=35.4)); east=base&~west
    held=now&~(((lat>44.2)&dac)|(P((49.2,9.4))&(lon>=8.3)&(lat>47.75)))
    G(east&held&~mes_lost(g),395)
    # --- the West
    L(P((53,-1.5)),408,410,(55,-2))
    L(D((51.2,3.2)),435,455,(52,5));L(D((49.2,6)),450,460,(50,7))
    L(P((48,8))&(lon<8.3)&base,430,456,(48.6,8));L(D((48.6,1)),464,486,(48.2,-3))
    aq=D((48.6,1))&(lat<46.6);L(aq,418);L(D((43.6,-.3)),418,430,(44.5,0));L(D((46,2.5)),463,475,(46.8,1))
    L(D((47.4,4.4)),443,458,(46.6,6.2));L(D((44.8,4.8)),456,476,(46,5.5));L(D((45.2,6.6),(44.3,6.6),(43.8,6.6))&~italy,470,477,(46,6.2));L(box(45,47.3,6,8.6)&base&~italy,455,476,(46.5,6.5))
    L(D((42.8,-7)),409,411);L(D((39.5,-7)),411,440,(38.6,-9));L(D((39.5,-3)),438,465,(38,-5));L(D((41.6,-1)),466,473,(42.5,-3));L(box(38,40.4,1,4.6)&base,455)
    L(P((35,2),(34,-5),(31.8,-8))&(lon<5.6)&base,429,440,(35.8,-5.5));L(D((34.5,6.5))&base,435,439,(36,5));L(P((36,7.2))&(lon>5)&base,435,439,(36,5));L(P((36,9.7))&box(33.4,38,7,12)&base,439);L((lat<33.4)&(lon<19)&(lon>8)&base,450,456,(33.5,11))
    L(D((42.1,9.1),(40,9)),455);L(D((37.5,14.2)),468,476,(37.8,12.5))
    L(D((47.9,15)),470,482,(48.3,14.5));L(D((47,14.5)),476,482,(47.5,14));L(P((48.2,11.2),(46.8,10))&~italy&base,460,476,(48.6,11))
    L(D((46.8,17.5),(46.6,19)),406,433,(47.5,19.5));L(D((45.6,16.8),(45.1,18.9)),433,455,(45.5,19));L(D((44,17))&(lon<19.3),480)
    L(italy,476,477,(44.5,11.5))
    L(west&base&~D((48.6,1)),481);L(west&base,487)
    # --- Justinian
    afr=P((36,9.7))&box(33.4,38,7,12);num=P((36,7.2))&(lon>5);G(afr&base,533);G(num&base,534,540,(36.5,8));G((lat<33.4)&(lon<19)&(lon>10)&(lat>30.6)&base,533)
    sic=D((37.5,14.2));sar=D((40,9));cor=D((42.1,9.1));bal=box(38,40.4,1,4.6)
    G(sic,535);G(sar|cor,534);G(bal&base,534)
    dalm=D((44,17))&(lon<19.3);G(dalm,535,537,(42.5,18))
    G(italy&(lat<42.3),536);G(italy&(lat>=42.3)&(lat<45),538,555,(42,13));G(italy&(lat>=45),555,562,(45,12))
    spa=poly((38.4,-.4),(37.9,-1.8),(37.6,-3.8),(37.3,-5.2),(36.9,-6.6),(35.9,-6.2),(36,-4),(36.3,-2),(37,-1))|poly((35.95,-5.6),(35.95,-5.1),(35.6,-5.1),(35.6,-5.6));G(spa,552);L(spa,615,625,(37.6,-1))
    # Lombards
    lig=italy&(lat>43.9)&(lat<44.75)&(lon<10);ven=italy&box(44.7,45.9,12.1,13.7);rav=italy&poly((45,12.6),(44.9,11.5),(44.4,11.2),(43.9,11.9),(43.3,12.4),(43.3,13.8),(44,12.9));rome=italy&poly((42.6,11.6),(42.4,12.6),(41.9,13.2),(41.2,13.6),(41,13),(41.8,12));cori=italy&poly((43.4,12.3),(43.3,12.9),(42.4,12.9),(42.3,12.4))
    nap=italy&near(40.8,14.4,45);cal=italy&(lat<39.6)&(lon>15.2);apu=italy&(lon>16.2)&(lat<41.4)&~cal
    keep=ven|rav|rome|cori|nap|cal|apu|lig
    L(italy&~keep&(lat>43.8),568,572,(46,13.3));L(italy&~keep&(lat<=43.8)&(lat>41.6),570,579,(43.8,11));L(italy&~keep&(lat<=41.6),571,592,(41.1,14.8))
    L(lig,641,644,(44.4,9));L(apu,668,686,(41.2,16.3));L(rav,745,751,(43.4,13));L(cori,740,751);L(rome,752,757);L(ven,775,810);L(nap,765,840)
    L(sic,827,902,(37.65,12.5));L(sar,760,840);L(cor,710,770);L(bal&base,740,850)
    G(apu|(italy&(lat<41.2)&(lon>15.4)&~cal),871,890,(41.1,16.8));L(apu|(italy&(lat<41.2)&(lon>15.4)&~cal),1042,1071,(41.1,15.6));L(cal,1050,1060,(39.6,16.2))
    # Africa
    L(num&base,683,700,(34.8,5.5));L(afr&base,665,698,(33.8,9));L((lat<33.4)&(lon<19)&(lon>8)&base,643,647,(32.8,16))
    # --- the East: Persian war, then the Arab conquests
    syr=base&(lat<37.3)&(lon>35.1)&(lat>28)&~((lat<31.3)&(lon<34.2))&(lon<41);tur=syr&(lat>36.8)&(lon<37.5);syr=syr&~tur;mesp=mes&(lon<=40.9)
    egy=base&(lat<32)&(lon>25)&~syr;cyr=base&(lat<33.5)&(lon>19)&(lon<=25)
    L(mesp,606,611,(37,41));G(mesp,628);L(mesp,637,640,(36,39))
    L(syr,611,616,(36.2,37));G(syr,628,629);L(syr,634,638,(31.5,36))
    L(egy,618,621,(31,32.5));G(egy,629);L(egy,639,642,(31,32.5));L(cyr,642,645,(31,25))
    L(base&(lat<35.4)&(lon>34.4),643);L(base&(lat<33.8)&(lon>19),646)
    # --- the Balkans
    bal2=base&~grow(dac&(lat>44.4),14)&(lat>39.9)&(lon>19.3)&((lon<29.3)|((lat>42)&(lon<31)))&~((lon>25.9)&(lat<40.55))
    thr=bal2&(lon>25.2)&(lat<42.7);dob=bal2&(lat>43)&(lon>25.5);thes=near(40.55,23.2,90)&base
    inn=bal2&~thr&~dob&~thes
    hel=base&(lat<=39.95)&(lat>36.2)&(lon<24.6)&(lon>19.3);coastg=near(38,23.7,75)|near(37.8,23,70)|near(39,23.2,45)|near(36.7,23,40)
    hin=hel&~coastg
    L(base&~bal2&(lat>42.8)&(lat<48)&(lon>19.3)&(lon<30.5)&~dob,606)
    L(inn,582,615,(45,21));L(dalm,602,619,(43.8,18));L(hin,587,620,(41,22));L(dob,602,681,(45,27.5))
    pel=hin&(lat<38.35);G(pel,783,806,(38,23));G(hin&~pel,790,880,(38.6,23.4))
    maced=inn&(lat<41.6);G(maced,800,875,(40.6,23.5))
    # Bulgaria takes, then loses
    rest=inn&~maced;bulE=(rest&(lon>24.5))|dob;bulW=rest&(lon<=24.5)
    G(bulE,971,1001,(43.2,27.8));G(bulW,1001,1018,(42.2,24.5));L(bulW&(lat>42.2),1180,1190,(43.5,20.5));L(bulE,1185,1190,(43,25.6));L(bulW&(lat<=42.2),1190,1207,(43,23.5))
    # --- Anatolia and the islands
    ana=base&(lat>35.9)&(lat<42.3)&(lon>26)&~syr&~mesp&~thr&~bal2;ana=ana&~((lon<28.2)&(lat>40.55))
    cre=near(35.2,24.9,170)&base&(lat<35.8);cyp=near(35.1,33.2,140)&base&(lat<35.75)&(lon<34.7)
    arm=(ana&(lon>38.3)&~((lat>40.4)));cil=((ana&(lon>33.9)&(lat<37.5))|tur)
    L(cre,824,828);G(cre,961);L(cyp,688,692);G(cyp,965);L(cyp,1184,1191);L(cre,1204,1210)
    L(cil,637,700,(36.3,36.5));L(arm&~cil,640,655,(38,40.5))
    G(cil,962,966,(37.4,35.5));G(arm&~cil,928,952,(38.6,38));
    ant=syr&box(34.7,37.3,35.3,37.2);G(ant,968,970);armx=land&poly((38.2,38.4),(37.7,40),(38,43),(37.9,44.4),(39,44.6),(40.9,44.2),(41.2,42.5),(40.6,41),(39.5,40.7));G(armx&~ana,1000,1045,(39.5,40.5));ede=mesp&near(37.2,38.9,90);G(ede,1031)
    L(armx&~ana,1064,1071,(40.5,44));L(ant,1084,1085);L(ede,1078,1087)
    pontus=ana&(lat>40.45)&(lon>34.5);south=ana&(lat<37.2)&(lon<33.9)&(lon>30);wcoast=ana&(lon<30.4)&~south;nco=ana&(lat>40.7)&(lon<=34.5)&(lon>=30.4)
    L(ana&~pontus&~cil,1071,1081,(39,42));L(cil,1072,1084,(38,37))
    L(base&(lat<37.3)&(lon>35.4),1090)
    bos=near(40.95,29.3,45)&ana; G(bos,1081)
    G(wcoast&~bos,1097,1118,(40.4,29.7));G(nco,1097,1110,(41,30.5));G(south&(lat<37),1100,1120,(36.6,29.5));L(south&(lat<37),1180,1207,(36.4,33.5));L(nco,1190,1214,(41.5,34.4))
    L(pontus,1204)
    # --- 1204: Constantinople falls to crusaders, and the empire carries on from Nicaea
    eur=(thr|maced|thes|coastg|hin)&base;isl=base&(lat>35.8)&(lat<40.4)&(lon>24.2)&(lon<26.2)
    L(eur,1204,1205);L(isl,1204,1207)
    G(isl&(lon>25.3),1225,1250);nthr=thr&(lat<42.6);G(maced|thes,1242,1259,(41,24));G(thr&~near(41.05,28.9,40),1235,1247,(40.5,26.5));G(near(41.05,28.9,40)&thr,1261)
    G(hin&(lat>=39.2),1259,1264,(40.3,22));mor=hin&(lat<37.9);G(mor|(coastg&(lat<37.7)),1262,1321,(37,22.4));G(pel&~mor,1400,1430,(37.8,22))
    L(base&(lat>42.7)&(lon>19.3)&(lat<50),1208)
    # the end
    L(wcoast&(lat<38.7)&~bos,1269,1304,(37.3,30));L((wcoast|bos)&(lat>=38.7),1299,1337,(39.7,30.3))
    L((maced|hin)&(lat>=39.2)&~thes,1334,1348,(42,21));L(thr&~near(41.1,28.6,70),1354,1372,(40.4,26.7));L(thes,1383,1387);G(near(40.6,23,45)&thes,1403);L(near(40.6,23,45)&thes,1423,1430)
    L(near(41.1,28.6,70)&thr,1453,1453.4);L(mor|coastg|pel,1458,1460,(38.2,22.5));L(isl,1330,1460);L(base,1461)
def mes_lost(g): return g['mes']&(g['lon']>40.9)
