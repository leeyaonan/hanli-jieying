// Rough, steep rain-weathered stone. Sparse ochre strata between cool
// basalt plates. Dark, moist moss at the roots supports the visible canopy.
vec3 face=vCliff*vec3(.087,.042,.087);
// Estimate the local world-space footprint, including foreshortening.
// Keep broad bedding and cliff silhouettes, taper subpixel grains first.
float footprint=max(length(dFdx(vCliff)),length(dFdy(vCliff)));
vec3 detail=1.-smoothstep(vec3(.46),vec3(1.65),footprint*vec3(.62,1.1,3.1));
float bedding=f3(face*vec3(.41,1.48,.42));
vec3 fracture=vCliff*vec3(.18,.062,.18)+vec3(.72*boulder,.64*bedding,.91*flake);
float plane=f3(fracture);
float flint=mix(.5,f3(fracture.zxy*3.45+vec3(.36*bedding,.78*plane,.62*plane)),.34+.66*detail.x);
vec3 grit=vec3(fracture.x,4.14*fracture.y,fracture.z)*5.1;
float gritA=mix(.5,noise3(grit+.73*plane),.19+.81*detail.y);
float gravel=mix(.5,ns(grit*3.16),detail.z);
float fractureR=abs(plane-.52+.13*(bedding-.5));
float fissure=smoothstep(.018,.108,fractureR+.064*(flint-.5));
float bed=smoothstep(.021,.108,abs(flint-.46+.105*(gritA-.5)));
float scree=pow(gravel*.31+gritA*.38+flint*.39+.42,3.);
float crag=clamp(.21+.98*plane+.83*(flint-.36)+.85*(bedding-.5),.08,1.33);
float facing=smoothstep(.26,.68,boulder*.64+.48*bedding-.09);
float wet=smoothstep(.415,.636,vSun*.461+.29*boulder+.283*plane+.31*flint+.12*gritA);
float shrub=pow(max(.1,gritA+gravel*.57),2.2);
vec3 basalt=mix(vec3(.046,.051,.061),vec3(.414,.322,.224),crag*facing);
basalt=mix(basalt,vec3(.286,.276,.263),bedding*.32+.22*plane);
basalt*=.19+.85*fissure*(.38+.72*bed);
basalt*=.39+1.09*scree;
vec3 leaf=mix(vec3(.008,.021,.016),vec3(.078,.118,.026),facing);
leaf*=.157+1.31*shrub;
float floorOcc=smoothstep(.21,.61,flake*.44+.26*gritA+.153*flint+.197*gravel);
leaf*=.31+1.14*floorOcc;
vec3 cragAlbedo=mix(basalt,leaf,wet);
diffuseColor.rgb=base*cragAlbedo*(.75+.47*flake)*mix(vec3(1.),vec3(.427,.526,.547),uWeather);
