# Intelligens klíma- és fűtésvezérlés

**v1.4.0 · Casa Glass**

Casa Glass vezérlők. A jelzett aktív hűtés kék, a fűtés arany kiemelést kap. Az üzemmódok és a célhőmérséklet kezelése változatlan.

HACS-frissítés után töltsd újra a műszerfalat. A meglévő YAML használható.

HACS irányítópult-kártya a klímákhoz, a központi fűtéshez és az Aqara E1-hez.

## Telepítés

**Jelenlegi verzió: v1.4.0.** A verziószám a kártya fejlécében is látszik.

1. A HACS **Egyéni tárolók** menüjében add hozzá a
   [GitHub-tárolót](https://github.com/cia1977/intelligent-climate-heating-card)
   az **Irányítópult (Dashboard)** kategóriában, majd töltsd le a kártyát.
2. A Home Assistant **Beállítások → Irányítópultok** alatt hozz létre egy
   irányítópultot **Klíma és fűtés** címmel és **`mdi:home-thermometer-outline`**
   ikonnal. Kapcsold be a **Megjelenítés az oldalsávon** beállítást.
3. Az új irányítópult teljes YAML-szerkesztőjébe illeszd be:

```yaml
views:
  - title: Klíma és fűtés
    path: vezerles
    icon: mdi:home-thermometer-outline
    type: panel
    cards:
      - type: custom:intelligent-climate-heating-card
```

A HACS a kártyát telepíti. Az oldalsáv címe és ikonja a Home Assistant
irányítópult-beállításában adható meg.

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

Az E1 elemének százaléka külön sorban látható, 15% vagy alacsonyabb szintnél figyelmeztető színnel.

Ha az Aqara E1-et levetted, a kártya YAML-jában a `type` mellé írd be: `radiator: false`. Ez elrejti a radiátorvezérlőt, az elemjelzést és az adatlapot.

A v1.3.2 alapértelmezésben a klímákat és a központi fűtést mutatja. Az E1 szakasz megjelenítéséhez add meg a `radiator` mezőben az entitásazonosítót a fenti példa szerint.
