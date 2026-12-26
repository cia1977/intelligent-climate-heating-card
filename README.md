# Intelligens klíma- és fűtésvezérlés

HACS irányítópult-kártya a klímákhoz, a központi fűtéshez és az Aqara E1-hez.

## Telepítés

A repó gyökerébe kerüljön a JavaScript-fájl, a hacs.json és ez a README.
A GitHub-tárolót a HACS Egyéni tárolók menüjében add hozzá **Irányítópult**
kategóriában. Letöltés után a kártyát a kártyaválasztóból vagy YAML-lal add hozzá.

```yaml
type: custom:intelligent-climate-heating-card
```

A Casa entitások előre be vannak állítva. Eltérő entitásokhoz:

```yaml
type: custom:intelligent-climate-heating-card
ac_entities:
  - climate.etkezo_klima
  - climate.halo_klima
heating_entities:
  - climate.h_c_vezerlo_foldszint
  - climate.h_c_vezerlo_emelet
radiator: climate.aqara_radiator_thermostat_e1
```

Az Aqara E1 lenyitható részében a klímaentitás attribútumai és az ugyanahhoz az
eszközhöz tartozó, betöltött HA-entitások jelennek meg. A kártya a meglévő
Home Assistant entitásokat vezérli. A kazán fűtési igényét a meglévő vezérlés kezeli.

## Számított fűtési igény (v1.1.0)

Az Aqara E1 adatlapjának fejlécében és részleteiben látszik a számított igény.
Fűtési módban legalább 0,5 °C eltérésnél kapcsol be, és a célhőmérséklet
elérésekor kikapcsol. Hiányzó vagy elérhetetlen adatoknál a jelzés ismeretlen.
A hiszterézis a kártya megnyitása alatt működik. A kijelzés nem indítja a kazánt.
