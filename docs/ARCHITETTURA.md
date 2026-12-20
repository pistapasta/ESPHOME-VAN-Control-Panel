# ESP32_CAMPER – Architettura modulare ESPHome

Documento tecnico del progetto. Descrive come sono organizzati i file, come comunicano i nodi (con la **tabella degli ID ESP-NOW**), cosa cambia rispetto al file unico originale `esp32-lcd4-v4.yaml` (4344 righe) e quali verifiche sono state fatte.

Per l'installazione e l'uso vedi il [README](../README.md).

## 1. Versioni e stato della verifica

| Voce | Valore |
|---|---|
| ESPHome richiesto | ≥ 2026.7.4 (componente `waveshare_io_ch32v003`) |
| ESPHome usato per la validazione | **2026.12.1**  |
| LVGL | 9.6.0 (quella inclusa in ESPHome 2026.12) |
| Piattaforma | ESP32-S3, ESP-IDF, PSRAM octal 80 MHz, flash 16 MB |

## 2. Struttura

```
ESP32_CAMPER/
├── camper_main.yaml        identità, esp32, logger/api/ota/wifi, substitutions, globali di sistema, packages
├── secrets.example.yaml    modello dei segreti (copiare in secrets.yaml, non versionato)
├── hardware.yaml           i2c, expander CH32V003, spi, display, touch, backlight, buzzer, CAN, RS485,
│                           psram, power-cycle GT911, base LVGL (display/touch/rotazione)
├── camper-webapp.js        webapp servita dal display
├── fonts/materialdesignicons-webfont.ttf
├── devices/
│   ├── communication.yaml  ESP-NOW (peer, filtro mittenti, dispatcher rx_handler), SNTP, IP Wi-Fi
│   ├── solar.yaml          Renogy DCC MPPT: sensori, link, decodifica, card Home "Carica" e "Fotovoltaico"
│   ├── Shunt.yaml          INA226: sensori, link, decodifica, card Home "Consumi"
│   ├── temperature.yaml    DHT22: sensori, link, decodifica, card Home "Interno"
│   ├── battery.yaml        BMS JBD: sensori, link, comandi, switch, decodifica, storico 12 h, pagine Batteria e Stato BMS
│   ├── lighting.yaml       2 Shelly Plus Uni (RPC), Rele_1..6, polling, pagina Relè
│   ├── truma.yaml          predisposizione, pagina vuota
│   └── vevor.yaml          riscaldatore Vevor: sensori, comandi, switch, decodifica, aggiornamento pagina e pagina webasto
├── interface/
│   ├── fonts.yaml          tutti i font + default_font
│   ├── styles.yaml         style_definitions (card, riga, nav, nav attivo)
│   ├── navbar.yaml         navbar unica + logica di layout e di pagina attiva
│   ├── webserver.yaml      web_server + js_include
│   ├── home.yaml           cornice pagina Home: titolo e orologio
│   └── settings.yaml       backlight, timeout, screensaver, diagnostica, riavvio, pagina Parametri
├── homeassistant/
│   ├── camper-dashboard.yaml     dashboard Lovelace
│   └── camper-automations.yaml   automazioni di esempio (notifiche)
└── docs/
    ├── ARCHITETTURA.md     questo documento
    └── images/             immagini di esempio del README (generate, non schermate reali)
```

Regola di progetto: **ogni dispositivo sta in un solo file** di `devices/`, con sensori, binary sensor, comandi, switch, script, variabili, comunicazione e grafica LVGL. `home.yaml`, `settings.yaml` e `vevor.yaml` non erano nella struttura inizialmente richiesta, ma il file originale conteneva queste funzioni (cornice della Home condivisa tra tre dispositivi, pagina Parametri con screensaver, pagina `webasto`).

### Come funziona l'unione dei package
- Una sola istanza `lvgl:`; ogni modulo aggiunge i propri pezzi.
- Le pagine esistenti si estendono con `id: !extend <pagina>` (ESPHome unisce le liste dei widget). La Home è dichiarata in `home.yaml` (prima in elenco ⇒ pagina iniziale) e ricevuta da `solar`, `Shunt`, `temperature`.
- Il tocco (`on_touch`/`on_release`) è aggiunto da `settings.yaml` al touchscreen di `hardware.yaml` con `!extend my_touchscreen`.
- **Ordine dei package**: `navbar` deve precedere `settings`, così nel `top_layer` la copertura dello screensaver resta *sopra* la navbar (a display spento un tocco sveglia, non naviga).
- Le liste (`interval`, `globals`, `script`, `sensor`, …) dei vari moduli vengono concatenate: ogni modulo può quindi avere i propri `interval` senza interferire con gli altri.

## 3. Comunicazione ESP-NOW

### 3.1 Formato dei pacchetti
Ogni pacchetto è `[ID][payload…]`, con almeno 2 byte (altrimenti viene scartato). I valori multi-byte sono **little-endian**. Un `float` occupa 4 byte, quindi un pacchetto float è lungo 5 byte.

Percorso di ricezione (`devices/communication.yaml`):

1. Il pacchetto arriva da `on_receive` (peer noto), `on_broadcast` o `on_unknown_peer`. Con `auto_add_peer: true` un mittente sconosciuto viene aggiunto come peer e il suo pacchetto arriva comunque ai gestori: per questo il filtro non sta nei trigger.
2. I tre percorsi chiamano lo script `rx_handler(payload, mac)`.
3. `rx_handler` **scarta i pacchetti il cui MAC non è tra** `bms_mac`, `renogy_mac`, `vevor_mac`, `espnow_extra_mac` (avviso nel log al massimo ogni 10 s).
4. Il dispatcher smista per ID al decoder del modulo proprietario (`rx_solar`, `rx_temperature`, `rx_shunt`, `rx_battery`, `rx_vevor`). Un ID non gestito viene loggato come "ID sconosciuto" solo se il pacchetto è lungo 5 byte.

### 3.2 ID ricevuti (nodi → display)

**Renogy DCC MPPT** → `devices/solar.yaml` (`rx_solar`). Pacchetti float di 5 byte, salvo dove indicato.

| ID | Nome entità | Formato | Unità | Funzione |
|---:|---|---|---|---|
| 0 | `DCC_Status` | testo ASCII (lunghezza variabile, senza terminatore) | – | Stato di carica testuale del Renogy |
| 1 | `DCC_BS_Percent` | float | % | Stato di carica della batteria servizi, lato Renogy |
| 2 | `DCC_BS_Volt` | float | V | Tensione batteria servizi (Renogy) |
| 3 | `DCC_BS_Amps` | float | A | Corrente batteria servizi (Renogy) |
| 4 | `DCC_BS_Temp` | float | °C | Temperatura batteria servizi (sonda Renogy) |
| 5 | `DCC_Temp` | float | °C | Temperatura del caricabatterie |
| 6 | `DCC_BM_Volt` | float | V | Tensione lato alternatore/motore (card Home "Carica") |
| 7 | `DCC_BM_Amps` | float | A | Corrente lato alternatore/motore |
| 8 | `DCC_BM_Power` | float | W | Potenza lato alternatore/motore |
| 9 | `DCC_FV_Volt` | float | V | Tensione del campo fotovoltaico |
| 10 | `DCC_FV_Amps` | float | A | Corrente del fotovoltaico |
| 11 | `DCC_FV_Power` | float | W | Potenza del fotovoltaico |
| 12 | `DCC_Today_Max_Charging_W` | float | W | Potenza massima in carica di oggi |
| 13 | `DCC_Today_Max_Discharging_W` | float | W | Potenza massima in scarica (consumo) di oggi |
| 14 | `DCC_Today_Charging_Ah` | float | Ah | Carica accumulata oggi |
| 15 | `DCC_Today_Discharging_Ah` | float | Ah | Scarica di oggi |
| 16 | `DCC_Today_Power_Generation_Wh` | float | Wh | Energia generata oggi |
| 17 | `DCC_Today_Power_Consumption_Wh` | float | Wh | Energia consumata oggi |
| 18 | `DCC_Total_Power_Generation_kWh` | float | kWh | Energia generata in totale |
| 30 | `DCC_BLE_Online` | 1 byte (0/1) | – | Bluetooth tra il nodo e il Renogy connesso |

**DHT22** → `devices/temperature.yaml` (`rx_temperature`), float.

| ID | Nome entità | Unità | Funzione |
|---:|---|---|---|
| 19 | `DHT_Humidity` | % | Umidità interna |
| 20 | `DHT_Temperature` | °C | Temperatura interna |

**Shunt INA226** → `devices/Shunt.yaml` (`rx_shunt`), float.

| ID | Nome entità | Unità | Funzione |
|---:|---|---|---|
| 21 | `Shunt_Volt` | V | Tensione del bus (consumi) |
| 22 | `Shunt_Amps` | A | Corrente dei carichi |
| 23 | `Shunt_Power` | W | Potenza dei carichi |
| 24 | `Shunt_Difference` | mV | Caduta di tensione sullo shunt |

**BMS JBD** → `devices/battery.yaml` (`rx_battery`).

| ID | Lunghezza | Contenuto (byte dopo l'ID) | Entità aggiornate |
|---:|---:|---|---|
| 40 | 17 | 8 × `int16`: tensione ÷100 (V), corrente ÷100 (A), SOC ÷10 (%), temperatura ÷10 (°C), capacità ÷100 (Ah), potenza ÷10 (W), potenza in carica ÷10 (W), potenza in scarica ÷10 (W) | `bms_voltage`, `bms_current`, `bms_state_of_charge`, `bms_Temperature`, `bms_capacity`, `bms_power`, `bms_power_charging`, `bms_power_discharging`; alimenta anche lo storico a 12 h |
| 41 | 4 | 1 byte di flag: bit2 `0x04` riscaldamento, bit3 `0x08` bilanciamento, bit4 `0x10` BMS online (BLE); poi `uint16` bitmask errori | `bms_state_heating`, `bms_state_balancing`, `bms_state_online`, `bms_errors_bitmask`, `bms_state_alarm` (bitmask ≠ 0), `bms_state_errors` (testo) |
| 42 | 6 | 1 byte di flag: bit0 `0x01` MOSFET carica, bit1 `0x02` MOSFET scarica; `int16` tempo di carica residuo ÷10 (h); `int16` tempo di scarica residuo ÷10 (h); `0x7FFF` = non disponibile | `bms_state_charging`, `bms_state_discharging`, `bms_switch_charging`, `bms_switch_discharging`, `bms_remaining_charging_time`, `bms_remaining_discharging_time` |

Bitmask errori del BMS (ID 41), dal bit 0: sovratensione cella, sottotensione cella, sovratensione pacco, sottotensione pacco, sovratemp. carica, sottotemp. carica, sovratemp. scarica, sottotemp. scarica, sovracorrente carica, sovracorrente scarica, cortocircuito, errore IC frontend, blocco MOSFET software.

**Vevor** → `devices/vevor.yaml` (`rx_vevor`).

| ID | Lunghezza | Contenuto (byte dopo l'ID) | Entità aggiornate |
|---:|---:|---|---|
| 60 | 10 | `[1]` flag: bit0 BLE connesso, bit1 modo automatico, bit2 ventola, bit3 altitudine · `[2]` potenza: 0 spento, 1 acceso, 2 raffreddamento · `[3]` stato 0–5: Ready, Warm-up, Self-test, Ignition, Heating, Shut down · `[4]` obiettivo: temperatura (auto) o livello 1–6 (manuale), 255 = n.d. · `[5–6]` temperatura ambiente `int16` ÷10 (°C), `0x7FFF` = n.d. · `[7]` temperatura scocca `uint8` (°C), 255 = n.d. · `[8–9]` tensione `int16` ÷10 (V), `0x7FFF` = n.d. | `Vevor_Room_Temp`, `Vevor_Shell_Temp`, `Vevor_Goal`, `Vevor_Target_Temp`, `Vevor_Fan_Level`, `Vevor_Voltage`, `Vevor_Heating`, `Vevor_Auto_Mode`, `Vevor_BLE_Online`, `Vevor_Power`, `Vevor_State`, `Vevor_Fan_Switch`, `Vevor_Altitude`, `Vevor_Switch_*`, `Vevor_Status` |

Intervalli di ID riservati dal dispatcher: `0`, `1–18`, `30` → Renogy · `19–20` → DHT22 · `21–24` → INA226 · `40–42` → BMS · `60` → Vevor.

### 3.3 Comandi inviati (display → nodi)

Il comando è un pacchetto `[ID][azione]` inviato con `espnow.send` al MAC del nodo. Non esiste conferma di consegna: l'esito si vede nel pacchetto di stato successivo.

| ID | Destinatario | Azione | Funzione | Dove viene inviato |
|---:|---|---:|---|---|
| 50 | BMS (`bms_mac`) | 1 | Reset errori / clear alarm | pulsante `BMS Reset Errori`, pagina Stato BMS |
| 50 | BMS | 2 | Bilanciamento (toggle) | `BMS Bilanciamento`, pagina Stato BMS |
| 50 | BMS | 3 | Carica (toggle MOSFET) | `BMS Charging Toggle`, `bms_switch_charging`, pagina Stato BMS |
| 50 | BMS | 4 | Scarica (toggle MOSFET) | `BMS Discharging Toggle`, `bms_switch_discharging`, pagina Stato BMS |
| 70 | Vevor (`vevor_mac`) | 1 | Accensione/spegnimento riscaldatore | `Vevor_Heat`, `Vevor_Switch_Power`, pulsante Accensione |
| 70 | Vevor | 2 | Ventola (switch) | `Vevor_Fan_Sw`, `Vevor_Switch_Fan`, pulsante Fan |
| 70 | Vevor | 3 | Modo altitudine | `Vevor_Altitude_Sw`, `Vevor_Switch_Altitude`, pulsante Altitudine |
| 70 | Vevor | 4 | Modo automatico/manuale | `Vevor_Mode`, `Vevor_Switch_Auto`, pulsante Modo |
| 70 | Vevor | 5 | Temperatura + | `Vevor_Temp_Up`, pulsante Temp + |
| 70 | Vevor | 6 | Temperatura − | `Vevor_Temp_Down`, pulsante Temp − |
| 70 | Vevor | 7 | Livello ventola + | `Vevor_Fan_Up`, pulsante Vent. + |
| 70 | Vevor | 8 | Livello ventola − | `Vevor_Fan_Down`, pulsante Vent. − |

Gli interruttori `bms_switch_*` e `Vevor_Switch_*` inviano lo stesso comando dei toggle, ma solo se lo stato reale riportato dal nodo è diverso da quello richiesto (per il Vevor anche solo se il nodo è raggiungibile e il BLE connesso; l'accensione solo da spento, lo spegnimento solo da acceso).

### 3.4 Stato dei collegamenti e dati non disponibili

Ogni modulo registra `millis()` dell'ultimo pacchetto ricevuto e, ogni 5 s, confronta con `espnow_timeout_s` (120 s di default; **15 s per il Vevor**):

| Nodo | Sensore di collegamento | Globale |
|---|---|---|
| Renogy (ID 0–18, 30) | `DCC_Link` | `dcc_last_ms` |
| DHT22 (ID 19–20) | `DHT_Link` | `dht_last_ms` |
| INA226 (ID 21–24) | `Shunt_Link` | `shunt_last_ms` |
| BMS (ID 40–42) | `bms_link` | `bms_rx_ms` |
| Vevor (ID 60) | `Vevor_Link` | `vv_last_ms` |

Quando un nodo cade, i suoi sensori numerici passano a `NaN` ("non disponibile" in HA, "--" sul display). Per il BMS anche gli stati MOSFET/bilanciamento/riscaldamento diventano sconosciuti e gli interruttori tornano OFF; **allarme ed elenco errori non vengono toccati**. I sensori `*_ble_online` e `bms_state_online` indicano invece il Bluetooth tra nodo e dispositivo, non il collegamento ESP-NOW.

## 4. Navbar e cambio layout (due modalità)
 una sola navbar nel `top_layer`, in due contenitori trasparenti e non cliccabili:
- `nav_grp_sx`: Home, Batteria, Truma – `nav_grp_dx`: Relè, Webasto, Parametri.

Gli id pagina e le azioni (`lvgl.page.show`) sono quelli originali. I pulsanti non avevano id: ho introdotto `nav_btn_*` e `nav_ic_*` (necessari per evidenziarli).

Allo `on_boot` (priorità −100) lo script `nav_applica_layout`:
1. legge la risoluzione reale: `my_display->get_width()/get_height()`;
2. sceglie la modalità: `nav_layout: "square"|"wide"` forza; con `"auto"` è panoramica se `larghezza/altezza > nav_wide_ratio` (default 1.5);
3. applica il layout.

| | Modalità A – quadrata (es. 480×480) | Modalità B – panoramica (es. 800×480) |
|---|---|---|
| Navbar | in basso, 6 pulsanti in orizzontale, **coordinate originali** (y=410, 68×60) | due colonne: sx = 3 pulsanti, dx = 3 pulsanti, larghe `(W−480)/2` (160 px a 800) |
| Area pagine | invariata | centrale, larga 480 |
| Come | contenitori a (0,410) e (240,410) | contenitori a x=0 e x=W−col, pulsanti 136×136 a 800×480 |
| Pagine | `pad_left/right = 0` | `pad_left/right = col` |

**Perché la grafica non viene toccata**: in LVGL le coordinate dei figli (`x`, `y`, `align`) sono relative all'area contenuto del genitore, cioè *dopo* il padding. Dando a ogni pagina un padding laterale pari alla colonna, l'area contenuto resta esattamente 480 px e **nessun widget originale cambia coordinate, dimensione o allineamento**.

La pagina attiva è evidenziata da `on_load` di ogni pagina (aggiunto da `navbar.yaml` con `!extend`) che chiama `nav_evidenzia`; lo Stato BMS evidenzia "Batteria", come nell'originale.

Parametri (in `camper_main.yaml`): `nav_layout`, `nav_wide_ratio`, `ui_content_w` (480).

Per un display 800×480 serve un `hardware.yaml` specifico (pin, driver, touch, PSRAM) e, se la scheda è diversa, il blocco `esp32:` di `camper_main.yaml`. **Non è stato scritto**: mancano i dati hardware del pannello (non inventare pin/driver).

## 5. Timer (`interval`)

| Periodo | Modulo | Azione |
|---|---|---|
| 3 s | vevor | `vv_aggiorna`: ridisegna la pagina, controlla il timeout (15 s) |
| 5 s | solar, Shunt, temperature, battery | controllo del collegamento e dati non disponibili |
| 5 s | lighting | polling Shelly 1 |
| 5 s | settings | cambio colore dello screensaver |
| 6 s | lighting | polling Shelly 2 |
| 10 s | hardware | spegne il buzzer |
| 10 s | settings | diagnostica |
| 10 s | home | orologio |
| 10 s | solar, Shunt, temperature, battery | aggiornamento delle etichette LVGL (valori non disponibili = "--") |
| 30 s | battery | contatore dello storico a mezz'ore |

## 6. Home Assistant

- **Entità**: quelle dei sensori, binary sensor, pulsanti, switch, luce e text sensor dei moduli. Il `friendly_name` è `Camper Control Panel`; gli `entity_id` restano quelli assegnati da HA alla prima adozione (la dashboard usa il prefisso `camper_camper_control_panel_`).
- **Statistiche**: tutti i sensori numerici hanno `state_class` (`measurement`, oppure `total_increasing` per i contatori Renogy) e `device_class` coerente (anche `duration` per i tempi residui del BMS).
- **Entità diagnostiche**: i sensori di collegamento e i codici grezzi `Vevor_Power`/`Vevor_State` hanno `entity_category: diagnostic`.
- **Switch**: `bms_switch_charging`, `bms_switch_discharging`, `Vevor_Switch_Power`, `_Fan`, `_Altitude`, `_Auto`. Con il collegamento caduto o il BLE assente tornano OFF e non inviano comandi.
- **Vevor**: `Vevor_Status` replica la logica dei chip del display (acceso = stato del riscaldatore; spento = Ready; raffreddamento = Shut down); `Vevor_Goal` è il valore grezzo, da `Vevor_Target_Temp` e `Vevor_Fan_Level` in base al modo.
- **Dashboard e automazioni**: cartella `homeassistant/`.

## 9. Problemi non risolti / limiti

1. **Layout panoramico non provato** su display né in simulatore: si basa sulla semantica LVGL del padding e su `lv_obj_set_pos/size`. Va verificato sul pannello 800×480.
2. **`hardware.yaml` per 800×480 non scritto** (servono i dati della scheda).
3. **MAC e timeout da verificare sul campo**: con i MAC a zero nessun pacchetto passa il filtro; `espnow_timeout_s = 120` è una stima dell'intervallo di trasmissione dei nodi.
4. **Interruttori senza stato "sconosciuto"**: gli switch template di questa versione di ESPHome non hanno `invalidate_state()`; a nodo caduto tornano OFF.
5. **Avviso preesistente** (non modificato): "OTA encryption does not cover the web_server OTA platform".
6. ESP-NOW non è autenticato: il filtro MAC riduce il rischio di pacchetti falsi, ma il MAC si può imitare.
