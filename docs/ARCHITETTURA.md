# ESP32_CAMPER – Architettura modulare ESPHome

Migrazione **conservativa** del file unico `esp32-lcd4-v4.yaml` (4344 righe) in un progetto a package.
Nessuna funzionalità è stata aggiunta o rimossa; le modifiche strutturali sono elencate al §5.

## 1. Versioni e stato della verifica

| Voce | Valore |
|---|---|
| ESPHome richiesto dal file originale | ≥ 2026.7.4 (componente `waveshare_io_ch32v003`, come da commento di testata) |
| ESPHome usato per la validazione | **2026.12.0** (non ho potuto verificare la tua versione installata) |
| LVGL | 9.6.0 (quella inclusa in ESPHome 2026.12.0) |
| Piattaforma | ESP32-S3, ESP-IDF, PSRAM octal 80 MHz, flash 16 MB |
| `esphome config` originale | valido |
| `esphome config` progetto modulare | **valido** (layout `auto` e `wide` forzato) |
| Generazione codice C++ (`esphome compile`, fase Python) | riuscita |
| Compilazione firmware completa | **NON eseguita** (vedi §7) |
| Prova su hardware | **NON eseguita** |

Il progetto è quindi *validato a livello di configurazione e codegen*, non dichiarato funzionante.

## 2. Struttura

```
ESP32_CAMPER/
├── camper_main.yaml        identità, esp32, logger/api/ota/wifi, globali di sistema, packages
├── secrets.yaml            PLACEHOLDER: inserisci i tuoi valori
├── hardware.yaml           i2c, expander CH32V003, spi, display, touch, backlight, buzzer, CAN, RS485,
│                           psram, power-cycle GT911, base LVGL (display/touch/rotazione)
├── camper-webapp.js        webapp servita dal display (invariata)
├── fonts/materialdesignicons-webfont.ttf
├── devices/
│   ├── communication.yaml  ESP-NOW (peer, dispatcher rx_handler), SNTP, IP Wi-Fi
│   ├── solar.yaml          Renogy DCC MPPT: sensori, decodifica, card Home "Carica" e "Fotovoltaico"
│   ├── Shunt.yaml          INA226: sensori, decodifica, card Home "Consumi"
│   ├── temperature.yaml    DHT22: sensori, decodifica, card Home "Interno"
│   ├── battery.yaml        BMS JBD: sensori, comandi, decodifica, storico 12 h, pagine Batteria e Stato BMS
│   ├── lighting.yaml       2 Shelly Plus Uni (RPC), Rele_1..6, polling, pagina Relè
│   ├── truma.yaml          predisposizione, pagina vuota
│   └── vevor.yaml          (aggiunto) riscaldatore Vevor: sensori, comandi, decodifica, pagina webasto
└── interface/
    ├── fonts.yaml          tutti i font + default_font
    ├── styles.yaml         style_definitions (card, riga, nav, nav attivo)
    ├── navbar.yaml         navbar unica + logica di layout e di pagina attiva
    ├── webserver.yaml      web_server + js_include
    ├── home.yaml           (aggiunto) cornice pagina Home: titolo e orologio
    └── settings.yaml       (aggiunto) backlight, timeout, screensaver, diagnostica, riavvio, pagina Parametri
```

`vevor.yaml`, `home.yaml`, `settings.yaml` non erano nella struttura richiesta ma il file originale contiene
queste funzioni (pagina `webasto`, cornice della Home condivisa tra 3 dispositivi, pagina `Parametri` e screensaver):
non potevano essere eliminate né attribuite a un dispositivo esistente.

### Come funziona l'unione dei package
- Una sola istanza `lvgl:`; ogni modulo aggiunge i propri pezzi.
- Le pagine esistenti si estendono con `id: !extend <pagina>` (ESPHome unisce le liste dei widget).
  La Home è dichiarata in `home.yaml` (prima in elenco ⇒ pagina iniziale) e ricevuta da `solar`, `Shunt`, `temperature`.
- Il tocco (`on_touch`/`on_release`) è aggiunto da `settings.yaml` al touchscreen di `hardware.yaml` con `!extend my_touchscreen`.
- **Ordine dei package**: `navbar` deve precedere `settings`, così nel `top_layer` la copertura dello
  screensaver resta *sopra* la navbar (a display spento un tocco sveglia, non naviga).

## 3. Navbar e cambio layout (due modalità)

**Prima**: 7 copie identiche della navbar (6 pulsanti a y=410, 68×60 px), una per pagina, con l'evidenziazione cablata a mano.
**Ora**: una sola navbar nel `top_layer`, in due contenitori trasparenti e non cliccabili:
- `nav_grp_sx`: Home, Batteria, Truma  –  `nav_grp_dx`: Relè, Webasto, Parametri.

Gli id pagina e le azioni (`lvgl.page.show`) sono quelli originali. I pulsanti non avevano id: ho introdotto
`nav_btn_*` e `nav_ic_*` (necessari per evidenziarli).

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

**Perché la grafica non viene toccata**: in LVGL le coordinate dei figli (`x`, `y`, `align`) sono relative all'area
contenuto del genitore, cioè *dopo* il padding. Dando a ogni pagina un padding laterale pari alla colonna, l'area contenuto
resta esattamente 480 px e **nessun widget originale cambia coordinate, dimensione o allineamento**. Non servono contenitori
intorno ai widget delle pagine né ricalcoli.

La pagina attiva è evidenziata da `on_load` di ogni pagina (aggiunto da `navbar.yaml` con `!extend`) che chiama
`nav_evidenzia`; lo Stato BMS evidenzia "Batteria", come nell'originale.

Parametri (in `camper_main.yaml`): `nav_layout`, `nav_wide_ratio`, `ui_content_w` (480).

Per usare un display 800×480 serve un `hardware.yaml` specifico (pin, driver, touch, PSRAM) e, se la scheda è diversa,
il blocco `esp32:` di `camper_main.yaml`. **Non l'ho scritto**: non ho i dati hardware di quel pannello (non inventare pin/driver).

## 4. Tabella di corrispondenza (righe del file originale → nuovo file)

| Righe originali | Contenuto | Nuovo file |
|---|---|---|
| 1–19 | commenti di testata, pin V4 | `hardware.yaml` |
| 21–27 | substitutions | `camper_main.yaml` |
| 29–32, 67–69 | name, friendly_name, comment, project | `camper_main.yaml` |
| 33–44 | `on_boot` prio 790 (power-cycle GT911) | `hardware.yaml` |
| 45–65 | `on_boot` prio −100 | `settings.yaml` (+ 1 riga in `battery.yaml`, + nuovo in `navbar.yaml`) |
| 70–76 | `esp32:` | `camper_main.yaml` |
| 78–80 | `psram:` | `hardware.yaml` |
| 82–105 | logger, preferences, debug, api, ota, wifi, captive_portal | `camper_main.yaml` |
| 107–155 | i2c, waveshare_io_ch32v003, spi, display, touchscreen (hw) | `hardware.yaml` |
| 156–173 | touch `on_touch`/`on_release` | `settings.yaml` (`!extend my_touchscreen`) |
| 175–217 | output (backlight, buzzer, SYS_EN), light | `hardware.yaml` |
| 219–225 | http_request | `lighting.yaml` |
| 230–242, 274–280 | globals luminosità/timeout/auto-off, screensaver | `camper_main.yaml` |
| 243–273, 281–284 | globals storico BMS, `last_bms_ms` | `battery.yaml` |
| 285–288, 296–307 | globals Vevor | `vevor.yaml` |
| 289–295 | globals attesa Shelly | `lighting.yaml` |
| 309–410 | font | `fonts.yaml` |
| 412–425 | canbus, uart RS485 | `hardware.yaml` |
| 427–436 | web_server | `webserver.yaml` |
| 439–470 | espnow | `communication.yaml` |
| 472–522 | script backlight/screensaver/timeout | `settings.yaml` |
| 524–549 | `ridisegna_grafico_bms` | `battery.yaml` |
| 551–642 | `vv_aggiorna` | `vevor.yaml` |
| 644–764 | `rl_apply`, `rl_input`, `shelly_poll_1/2` | `lighting.yaml` |
| 766–794 | `bms_stato_aggiorna` | `battery.yaml` |
| 796–939 | `rx_handler` | `communication.yaml` (dispatcher) + `rx_solar` / `rx_temperature` / `rx_shunt` / `rx_battery` / `rx_vevor` nei moduli |
| 941–957 | text_sensor | `communication.yaml` (IP), `settings.yaml` (motivo riavvio), `solar.yaml` (DCC_Status), `battery.yaml` |
| 959–1231 | sensor | `solar` / `temperature` / `Shunt` / `battery` / `vevor` per prefisso id |
| 1233–1297 | binary_sensor | `solar` / `battery` / `vevor` / `lighting` |
| 1299–1382 | button | `settings` (riavvio), `battery` (BMS), `vevor` |
| 1384–1527 | switch Rele_1..6 | `lighting.yaml` |
| 1529–1535 | time SNTP | `communication.yaml` |
| 1539–1557 | interval 30 s (storico) | `battery.yaml` |
| 1559–1581 | interval Shelly | `lighting.yaml` |
| 1583–1586 | interval Vevor | `vevor.yaml` |
| 1588–1596 | interval screensaver | `settings.yaml` |
| 1598–1600 | interval 10 s: buzzer off | `hardware.yaml` |
| 1601–1621 | interval 10 s: diagnostica | `settings.yaml` |
| 1622–1627 | interval 10 s: orologio | `home.yaml` |
| 1628–1637 / 1638–1657 / 1658–1667 / 1668–1720 | interval 10 s: INA / Renogy / DHT / BMS | `Shunt` / `solar` / `temperature` / `battery` |
| 1722–1728 | lvgl base (rotation, displays, touchscreens) | `hardware.yaml` (+ `default_font` in `fonts.yaml`) |
| 1729–1758 | style_definitions | `styles.yaml` |
| 1759–1776 | top_layer `saver_overlay` | `settings.yaml` |
| 1778–1794 | pagina_home: cornice | `home.yaml` |
| 1795–1854 / 1855–1884 / 1885–1914 | card Carica+FV / Consumi / Interno | `solar` / `Shunt` / `temperature` |
| 1999–2853, 2938–3177 | pagine Batteria, Stato BMS | `battery.yaml` |
| 3262–3264 | pagina Truma (vuota) | `truma.yaml` |
| 3349–3527 | pagina Relè | `lighting.yaml` |
| 3612–4044 | pagina Webasto | `vevor.yaml` |
| 4129–4260 | pagina Parametri | `settings.yaml` |
| 1915–1998, 2854–2937, 3178–3261, 3265–3348, 3528–3611, 4045–4128, 4261–4344 | 7 copie della navbar | sostituite da `navbar.yaml` |

## 5. Modifiche effettuate (tutte, incluse quelle non puramente di spostamento)

1. **Navbar** unica nel `top_layer` (era duplicata 7 volte) + script `nav_evidenzia` e `nav_applica_layout`; nuovi id `nav_*`.
2. **`saver_overlay`**: `width/height` da `480` a `100%` (stessa resa a 480×480; necessario per altre risoluzioni).
3. **`rx_handler`** diviso: dispatcher in `communication.yaml` + 5 script per dispositivo. Il codice di decodifica è lo stesso
   (verificato riga per riga); il log "ID sconosciuto" resta nel dispatcher con la stessa condizione (`size == 5`).
4. **`on_boot` −100**: da un blocco a tre trigger (settings, battery, navbar). L'ordine di esecuzione tra i tre non è garantito
   come prima; le azioni sono indipendenti tra loro (ridisegno grafico, aggiornamento controlli, evidenziazione navbar).
5. **`interval: 10s`**: da un blocco a 6 intervalli (uno per modulo). Stesse azioni (verificato); le fasi dei timer sono ora indipendenti.
6. **Touch**: gli handler `on_touch/on_release` sono in `settings.yaml` (dipendono dagli script screensaver).
7. **Pagina Truma**: `widgets: []` (conteneva solo la navbar).
8. Aggiunti i moduli `home.yaml`, `settings.yaml`, `vevor.yaml` (§2).
9. `secrets.yaml` con **placeholder** (non ho copiato segreti); incluso il font MDI scaricato dal repository Templarian; `camper-webapp.js` alla radice.
10. `esp32:` resta in `camper_main.yaml` (come da regola 8), `psram:` in `hardware.yaml`: cambiando scheda vanno rivisti entrambi.

**Non modificati**: GPIO, indirizzi I²C, frequenze, PWM, id di sensori/widget/script/pagine, nomi delle entità
(la webapp `camper-webapp.js` e Home Assistant continuano a funzionare con gli stessi nomi), testi e colori della grafica.

## 6. Verifiche eseguite (FASE 8)

Confronto programmatico tra la configurazione *unita* originale e quella nuova (ESPHome 2026.12.0):
- sensor (41), binary_sensor (19), text_sensor (4), button (13), switch (6), globals, font, i2c, display, touchscreen (a parte gli id automatici), output, light, espnow, canbus, uart, api, ota, wifi, web_server, time, http_request: **identici**.
- Pagine LVGL: 7 pagine nello stesso ordine; **widget identici** una volta tolti i 42 pulsanti navbar duplicati.
- Intervalli: stesse azioni per ogni periodo (10 s: 22 azioni; 30 s: 2; 3 s: 1; 5 s: 2; 6 s: 1).
- Script originali: stessi (rx_handler differisce per il solo smistamento); script nuovi: `rx_*`, `nav_*`.
- ID duplicati/mancanti: nessuno (la validazione li controlla). Dipendenze circolari: nessuna (i package sono inclusioni piatte).
- Dipendenze volute tra moduli: tutti → `hardware`, `fonts`, `styles`; `communication.rx_handler` → `rx_*` dei dispositivi (se rimuovi un dispositivo, toglilo anche dal dispatcher); `navbar` → tutte le pagine (id pagina) e `my_display`; Home/orologio/diagnostica → `sntp_time` (communication).

## 7. Problemi non risolti / limiti

1. **Compilazione non eseguita**: dall'ambiente di lavoro non sono raggiungibili Google Fonts, `dl.espressif.com` e il registro componenti Espressif, quindi il build ESP-IDF si ferma prima del compilatore. Va fatta sul tuo PC (`esphome compile camper_main.yaml`).
   Per la validazione ho usato un font locale al posto di `gfonts://Roboto`; nel progetto consegnato resta `gfonts://Roboto` come nell'originale.
2. **Layout panoramico non provato** su display né in simulatore: si basa sulla semantica LVGL del padding (documentata) e su `lv_obj_set_pos/size`. Va verificato sul pannello 800×480.
3. **`hardware.yaml` per 800×480 non scritto** (servono i dati della scheda).
4. **Versione ESPHome installata non verificata** (provato solo 2026.12.0). `!extend` sugli id di pagina/touchscreen e `on_load` delle pagine sono presenti in 2026.12.0; non verificati su 2026.7.4.
5. **Memoria/prestazioni non misurate**: non ho cambiato buffer, frequenza di aggiornamento né dimensione dei widget; aggiunti 2 contenitori, 6 timer in più al posto di 1 e 5 script di decodifica (chiamata annidata per pacchetto). Controlla heap libero e fluidità dopo il primo flash.
6. **Avviso preesistente** (non modificato): "OTA encryption does not cover the web_server OTA platform".
7. `secrets.yaml` contiene solo segnaposto: copia i tuoi valori reali (`wifi_ssid`, `wifi_password`, `ota_password`, `web_password`, `pistapasta_encryption_key`).

## 8. Ottimizzazioni proposte (NON applicate)

- Un unico `interval` di aggiornamento etichette Home, se vuoi meno timer.
- Sostituire il passaggio `payload` per copia tra dispatcher e script con una funzione C++ comune.
- `hardware_800x480.yaml` alternativo selezionabile da una substitution.
