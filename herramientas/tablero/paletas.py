"""Paletas compartidas de Snake Evolution. Rampas de oscuro a claro."""
MATERIALES = {
 "piedra":["#0c1113","#1c2427","#2a3538","#3d4a4d","#5b6b6c","#8a9a95"],
 "madera":["#1a0e08","#3b2114","#5b3520","#7f4d2b","#ab763f","#d6a262"],
 "brasa":["#3a1208","#8a3512","#cf6a1c","#f09a34","#ffcb62","#ffedb0"],
 "pergamino":["#3a281a","#8d6f45","#c2a36d","#dfc793","#eedcb0","#faf0d2"],
}
RESERVADOS = {"peligro":"#e4513a","trampilla":"#b48cff","moneda":"#f0b541","proteccion":"#7fc4cf"}
# suelo: [junta, losa A, losa B, detalle, detalle claro]; muro: [contorno, cara oscura, cara, cuerpo, canto, brillo]
# acento: [oscuro, medio, claro] vegetacion/material propio del bioma
BIOMAS = {
 "pradera":  {"suelo":["#14251b", "#1e3427", "#23402d", "#34603f", "#4c8052"],"muro":["#0c1312","#26322f","#3a4a45","#5c6f66","#8fa294","#b9c6ae"],"acento":["#1f4a32","#3a7a4d","#79b563"],"calor":"#54361a"},
 "raigambre":{"suelo":["#1c1315", "#30231f", "#3a2a24", "#584030", "#7a5b3e"],"muro":["#140b09","#38231a","#543524","#7a5236","#a87b4f","#cfa873"],"acento":["#3f4a22","#6f7d35","#b3b45a"],"calor":"#5e2c14"},
 "cisterna": {"suelo":["#0f2029", "#183040", "#1d3a4c", "#2a5866", "#3e7c84"],"muro":["#0a1218","#24384a","#38546a","#5b7f94","#93b4bd","#c9dbd3"],"acento":["#1d5560","#2f8286","#6bb8ae"],"calor":"#4a2320"},
 "osario":   {"suelo":["#17161c", "#292830", "#32313a", "#4c4954", "#6a6670"],"muro":["#14110f","#3a3430","#5a5147","#857a67","#b5a88b","#dccfad"],"acento":["#4a3a4e","#75607a","#a893a6"],"calor":"#4e2218"},
 "fragua":   {"suelo":["#0d0f12", "#1e2227", "#262b31", "#3c434b", "#566069"],"muro":["#08090b","#22272e","#363e48","#566270","#8795a1","#bcc7cb"],"acento":["#5a4420","#8f6d2f","#c9a14c"],"calor":"#561c0a"},
 "refugio":  {"suelo":["#22130c", "#3a2417", "#442b1b", "#5f3f28", "#825a37"],"muro":["#0c1113","#2a3538","#3d4a4d","#5b6b6c","#8a9a95","#b3bdb2"],"acento":["#7a2f22","#a8482f","#d08a4c"],"calor":"#3a2417"},
}
def rgb(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def lum(c):
    v=[(x/255/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4) for x in rgb(c)]
    return .2126*v[0]+.7152*v[1]+.0722*v[2]
def Lstar(c):
    y=lum(c); return 116*y**(1/3)-16 if y>.008856 else 903.3*y
def contraste(a,b):
    a,b=sorted((lum(a),lum(b)),reverse=True); return (a+.05)/(b+.05)
