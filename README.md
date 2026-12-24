# ESPHOME VAN Control Panel

Pannello di controllo per camper basato su **ESPHome**, **ESP32-S3** e display touch **Waveshare ESP32-S3-Touch-LCD-4 V4.0** (480×480).
Raccoglie i dati dei dispositivi di bordo via ESP-NOW, li mostra su un'interfaccia touch (LVGL) e li rende disponibili a **Home Assistant** e a una web app integrata.

## Cosa fa

| Area | Funzioni |
|---|---|
| ☀️ Solare e alternatore | Renogy DC-DC con MPPT: potenza, tensione, corrente, stato di carica |
| 🔋 Batteria | BMS JBD: stato di carica, tensione, corrente, storico a 12 h, allarmi, comandi carica/scarica/bilanciamento |
| ⚡ Consumi | Shunt INA226: potenza, tensione e corrente dei carichi |
| 🌡️ Clima | Temperatura e umidità interne (DHT22) |
| 💡 Relè | 4 canali su 2 Shelly Plus Uni (+ 2 predisposti) |
| 🔥 Riscaldatore | Vevor: accensione, modo, temperatura, ventola, altitudine |
| ⚙️ Sistema | Luminosità, spegnimento automatico, screensaver, diagnostica |

La pagina **Truma** è predisposta ma vuota. Il display adatta da solo la barra di navigazione: in basso su schermi quadrati, ai lati su schermi panoramici.

## Come appare

*Immagini di esempio generate dal layout del progetto con valori di fantasia: non sono foto del display reale.*

**Display 480×480** (barra in basso)

| Home | Batteria | Vevor |
|---|---|---|
| ![Home 480x480](docs/images/home_480x480.png) | ![Batteria 480x480](docs/images/batteria_480x480.png) | ![Vevor 480x480](docs/images/vevor_480x480.png) |

**Display 800×480** (pulsanti ai lati, grafica centrale invariata)
| Home | Batteria | Vevor |
|---|---|---|
| ![Home 800x480](docs/images/home_800x480.png) | ![Batteria 800x480](docs/images/batteria_800x480.png) | ![Vevor 800x480](docs/images/vevor_800x480.png) |

**pagina web** (autoadattivo) *immagini reali.  

| Home | Batteria | dettagli Batteria |
|---|---|---|
| ![Home web](docs/images/home_web.png) | ![Batteria web](docs/images/batteria_web.png) | ![batteria_dettagli web](docs/images/batteria_dettagli_web.png) |
  
| Vevor | Output | Dettagli ESP |
|---|---|---|
| ![Vevor web](docs/images/vevor_web.png) | ![Output web](docs/images/Output_web.png) | ![dettagli web](docs/images/dettagli_web.png) |

## Struttura

```text
camper_main.yaml        configurazione principale e elenco dei moduli
display.yaml           display, touch, I²C, backlight, CAN, RS485 (specifico della scheda)
secrets.example.yaml    modello dei segreti → copiarlo in secrets.yaml
devices/                un file per dispositivo (sensori, comandi, decodifica, grafica)
  communication.yaml    ESP-NOW, filtro mittenti, orologio
  solar · Shunt · temperature · battery · lighting · vevor · truma
interface/              font, stili, navbar, home, impostazioni, web server
homeassistant/          dashboard e automazioni di esempio
camper-webapp.js        web app servita dal display
docs/ARCHITETTURA.md    dettagli tecnici
```

Ogni file in `devices/` contiene tutto ciò che riguarda quel dispositivo, grafica LVGL compresa. ESPHome li unisce in un unico firmware.

## Installazione

**Servono:** ESPHome 2026.7.4 o successivo (validato fino alla 2026.12.1), accesso a Internet in compilazione (font Roboto) e il font `fonts/materialdesignicons-webfont.ttf` già incluso.

1. **Segreti** – copia il modello e compilalo:
   ```bash
   cp secrets.example.yaml secrets.yaml
   ```
   Genera una chiave API nuova con `openssl rand -base64 32`. `secrets.yaml` non viene versionato: non pubblicarlo mai.
2. **Indirizzi** – in `camper_main.yaml` imposta:

   | Voce | Significato |
   |---|---|
   | `bms_mac`, `renogy_mac`, `vevor_mac` | MAC dei nodi ESP32 (a zero = nessun pacchetto accettato) |
   | `espnow_extra_mac` | solo se INA226/DHT22 sono su un nodo con MAC diverso da Renogy |
   | `shelly1_host`, `shelly2_host` | IP dei due Shelly (meglio fissi) |
   | `espnow_timeout_s` | secondi senza pacchetti dopo i quali un nodo risulta non raggiungibile (default 60, Vevor compreso) |
   | `language` | lingua di display e webapp: `IT` o `EN` (file in `interface/language/`) |
   | `web_username` | utente di accesso alla webapp |
   | `netname` | nome mDNS: `http://<netname>.local` |
3. **Compila e carica** (la prima volta via USB):
   ```bash
   esphome config camper_main.yaml     # controlla la configurazione
   esphome compile camper_main.yaml    # compila
   esphome upload camper_main.yaml     # carica
   esphome logs camper_main.yaml       # log
   ```
4. **Controlla i log**: i pacchetti dei tuoi nodi non devono comparire come "MAC non autorizzato".

> I nodi periferici (Renogy, BMS, INA226, DHT22, Vevor) hanno un proprio firmware, non incluso. Devono inviare i pacchetti con gli ID descritti in `devices/communication.yaml`.

## Collegamenti e sicurezza ESP-NOW

- **Filtro mittenti**: il display scarta i pacchetti da MAC diversi da quelli configurati, così un dispositivo estraneo non può inserire dati o allarmi falsi. Il MAC si può imitare: per una protezione vera serve la cifratura ESP-NOW sui nodi.
- **Niente dati congelati**: se un nodo tace oltre `espnow_timeout_s` (60 s), i suoi valori diventano "non disponibili" in Home Assistant e "--" sul display. Allarme ed errori del BMS restano visibili.
- Ogni nodo ha un sensore di collegamento: `DCC_Link`, `Shunt_Link`, `DHT_Link`, `bms_link`, `Vevor_Link`. Non vanno confusi con `*_ble_online`, che indicano il Bluetooth tra nodo e dispositivo.

## Home Assistant

Il display espone le entità tramite l'API ESPHome cifrata (`friendly_name`: *Camper Control Panel*).

- **Dashboard**: `homeassistant/camper-dashboard.yaml` (Home, Batteria, Vevor, Relè, Energia, Sistema) – incollala nell'editor grezzo di una dashboard.
- **Automazioni**: `homeassistant/camper-automations.yaml` – notifiche per batteria bassa, allarme BMS, nodo perso, Vevor che smette di rispondere. Sostituisci `notify.notify` con il tuo servizio.
- **Nomi entità**: dashboard e automazioni usano il prefisso `camper_camper_control_panel_`. HA lo assegna alla prima adozione; se il tuo è diverso, basta "trova e sostituisci".
- **Statistiche**: i sensori hanno `device_class` e `state_class`, quindi HA conserva le statistiche a lungo termine. I contatori Renogy (`DCC_Today_*`, `DCC_Total_Power_Generation_kWh`) sono utilizzabili nella dashboard Energia.
- **Interruttori ON/OFF veri** (adatti alle automazioni): `bms_switch_charging`, `bms_switch_discharging`, `Vevor_Switch_Power`, `_Fan`, `_Altitude`, `_Auto`. Il comando parte solo se lo stato reale è diverso da quello richiesto. ESP-NOW non conferma la consegna: lo stato si aggiorna al pacchetto successivo. I pulsanti originali (`BMS Charging Toggle`, `Vevor_Heat`, …) restano invariati.
- **Vevor**: `Vevor_Status` (testo, come sul display), `Vevor_Target_Temp` (solo automatico) e `Vevor_Fan_Level` (solo manuale).
- Con la scarica del BMS in OFF i carichi del camper si spengono: la dashboard chiede conferma.

## Layout del display

In `camper_main.yaml`:

```yaml
nav_layout: "auto"      # auto | square | wide
nav_wide_ratio: "1.5"   # soglia larghezza/altezza per "wide" in modalità auto
ui_content_w: "480"     # larghezza dell'area grafica centrale
```

La risoluzione si dichiara in `display.yaml` (`screen_width`, `screen_height`): dimensioni di pulsanti e icone della navbar sono calcolate in compilazione. Su schermi panoramici la grafica resta larga 480 px al centro e la navbar si divide in due colonne. Commentando il package di un dispositivo spariscono anche pagina, pulsante e icona. Per un pannello diverso serve comunque un `display.yaml` dedicato (driver, pin, touch).

## Lingua

Un file per lingua in `interface/language/`, usato sia dal display sia dalla webapp. Per aggiungerne una, copia `IT.txt`, traduci i valori e imposta `language` in `camper_main.yaml`. Nomi delle entità e stati `Vevor_Status` non vengono tradotti (li usano dashboard e automazioni).

## Note e limitazioni conosciute

- I canali relè 5 (H2O) e 6 (gradino) sono attualmente segnaposto: le azioni scrivono nel log e non comandano un'uscita fisica.
- Il pulsante del relè 4 sul display usa solo "accendi": è il comportamento voluto per quell'uscita Shelly.
- La pagina Truma è solo predisposta e non implementa ancora il controllo della Truma Combi/CP Plus.
- I MAC nei segnaposto di `camper_main.yaml` sono a zero e vanno sostituiti (senza MAC corretti i pacchetti vengono scartati).
- La configurazione non include il firmware dei nodi periferici ESP-NOW.
- Il layout 800×480 non è accompagnato da una configurazione hardware 800×480.
- Le immagini nel README sono esempi generati, non schermate del dispositivo.
- Le ultime modifiche (filtro MAC, stato dei collegamenti, interruttori, `state_class`) sono state validate con `esphome config` e la generazione del codice C++ su ESPHome 2026.12.1, ma **non** con una compilazione completa né su hardware.
- Dopo il flash verificare touch, retroilluminazione, ricezione ESP-NOW, stato Shelly, memoria libera e fluidità LVGL.
- `docs/ARCHITETTURA.md` descrive il progetto prima di filtro MAC, stato dei collegamenti e interruttori.

## Sicurezza

- Non esporre web server o API direttamente su Internet; usa una rete Wi-Fi protetta.
- Web server con autenticazione Digest (utente `web_username`): cambia la password di esempio. Aggiornamento firmware da browser disattivato; resta possibile solo dal captive portal dell'access point di emergenza.
- Non committare credenziali, chiavi API o MAC/IP che vuoi tenere privati.

## Licenza

[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0): libero per uso personale, studio e hobby; l'uso commerciale richiede un accordo separato.
