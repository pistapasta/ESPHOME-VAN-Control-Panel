# ESP32_CAMPER

Sistema di supervisione e controllo per camper basato su **ESPHome**, **ESP32-S3** e display touch **Waveshare ESP32-S3-Touch-LCD-4 V4.0** (480×480).

Il firmware raccoglie dati da dispositivi distribuiti nel camper tramite ESP-NOW, mostra le informazioni su un'interfaccia LVGL e rende disponibili entità e comandi tramite API ESPHome e una web app integrata.

> **Stato del progetto:** configurazione modulare. Prima di caricare il firmware, personalizzare `camper_main.yaml` e `secrets.yaml` e verificare la configurazione sul proprio hardware.

## Funzionalità

- Interfaccia touch LVGL con pagina Home e pagine dedicate ai dispositivi.
- Layout della navbar adattivo:
  - display quadrato: barra di navigazione inferiore;
  - display panoramico: gruppi di pulsanti ai lati dell'area centrale.
- Monitoraggio del regolatore **Renogy DC-DC con MPPT**.
- Monitoraggio batteria e BMS JBD, inclusi storico grafico e comandi supportati dal protocollo del trasmettitore.
- Monitoraggio consumi tramite INA226.
- Ricezione di temperatura e umidità da sensore DHT22.
- Gestione di quattro canali Shelly Plus Uni tramite RPC HTTP; altri due relè sono predisposti come segnaposto.
- Monitoraggio e comandi del riscaldatore Vevor tramite un secondo ESP32 e ESP-NOW.
- Pagina Truma predisposta, attualmente vuota.
- Screensaver, regolazione retroilluminazione, timeout e diagnostica.
- Web server ESPHome con web app `camper-webapp.js`.

## Hardware di riferimento

| Componente | Riferimento nel progetto |
|---|---|
| MCU/display | Waveshare ESP32-S3-Touch-LCD-4 V4.0 |
| Display | 480×480, controller ST7701S |
| Touch | GT911 |
| IO expander | CH32V003, indirizzo I²C `0x24` |
| Memoria | Flash 16 MB, PSRAM octal 80 MHz |
| Framework | ESP-IDF |
| Comunicazione tra nodi | ESP-NOW |
| Rete | Wi-Fi, API ESPHome, web server |
| Bus aggiuntivi predisposti | CAN e RS485 |

La configurazione hardware è descritta in [`hardware.yaml`](hardware.yaml). Non collegare un pannello differente basandosi solo sulla risoluzione: pin, controller, touch, alimentazione e driver devono corrispondere alla specifica scheda.

## Struttura del repository

```text
ESP32_CAMPER/
├── camper_main.yaml                 # Configurazione principale e inclusione packages
├── hardware.yaml                    # Display, touch, I²C, expander, backlight, CAN, RS485
├── secrets.yaml                     # Segnaposto: credenziali locali da inserire
├── camper-webapp.js                 # Web app servita dal web server ESPHome
├── fonts/
│   └── materialdesignicons-webfont.ttf
├── devices/
│   ├── communication.yaml            # ESP-NOW, dispatcher, SNTP, IP
│   ├── solar.yaml                    # Renogy DCC/MPPT
│   ├── Shunt.yaml                    # INA226
│   ├── temperature.yaml              # DHT22
│   ├── battery.yaml                  # BMS JBD e storico
│   ├── lighting.yaml                 # Shelly e relè
│   ├── vevor.yaml                    # Riscaldatore Vevor
│   └── truma.yaml                    # Pagina Truma predisposta
├── interface/
│   ├── fonts.yaml                    # Font e icone
│   ├── styles.yaml                   # Stili LVGL condivisi
│   ├── navbar.yaml                   # Navigazione condivisa/adattiva
│   ├── home.yaml                     # Cornice Home e orologio
│   ├── settings.yaml                 # Impostazioni display e screensaver
│   └── webserver.yaml                # Web server e inclusione JavaScript
└── docs/
    └── ARCHITETTURA.md               # Dettagli migrazione, dipendenze e verifiche
```

I file in `devices/` e `interface/` sono inclusi tramite `packages:` in `camper_main.yaml`. ESPHome fonde i blocchi di configurazione dei package in un'unica configurazione firmware: non sono firmware separati né moduli caricabili a runtime.

## Requisiti software

- ESPHome **2026.7.4 o successivo** secondo i commenti del progetto, per il componente `waveshare_io_ch32v003`.
- La documentazione di progetto riporta una verifica della configurazione con ESPHome 2026.12.0 e LVGL 9.6.0.
- Accesso a Internet durante la compilazione per il download del font Roboto da Google Fonts.
- Toolchain ESP-IDF installata e funzionante tramite ESPHome.
- Il file `fonts/materialdesignicons-webfont.ttf` già presente nel repository.

La versione effettivamente installata va verificata con:

```bash
esphome version
```

## Configurazione iniziale

### 1. Configurare i segreti

Aprire `secrets.yaml` e sostituire tutti i valori di esempio:

```yaml
wifi_ssid: "NOME_WIFI"
wifi_password: "PASSWORD_WIFI"
ota_password: "PASSWORD_OTA_E_AP"
web_password: "PASSWORD_WEB"
pistapasta_encryption_key: "CHIAVE_API_BASE64_DI_32_BYTE"
```

La chiave API ESPHome deve essere una chiave Base64 valida che rappresenti 32 byte. Generarne una nuova per il proprio dispositivo; non riutilizzare chiavi di esempio.

**Non pubblicare mai credenziali reali o chiavi private su GitHub.** Il file incluso nel repository contiene valori segnaposto, non le credenziali personali.

### 2. Personalizzare indirizzi e MAC

In `camper_main.yaml` controllare le substitutions:

```yaml
substitutions:
  netname: "mc-camper"
  vevor_mac: "00:00:00:00:00:00"
  renogy_mac: "00:00:00:00:00:00"
  bms_mac: "00:00:00:00:00:00"
  shelly1_host: 192.168.1.5
  shelly2_host: 192.168.1.6
```

Sostituire:

- `vevor_mac` con il MAC reale del nodo ESP32 che gestisce il Vevor. 
- `renogy_mac` e `bms_mac` con i MAC effettivi dei rispettivi nodi, se diversi.
- `shelly1_host` e `shelly2_host` con gli indirizzi IP dei due Shelly.
- `netname` con il nome mDNS desiderato.

È consigliabile assegnare IP fissi o prenotazioni DHCP ai dispositivi Shelly.

### 3. Controllare i nodi ESP-NOW

I nodi Renogy, BMS, INA226, DHT22 e Vevor devono trasmettere pacchetti nel formato e con gli identificativi previsti dal dispatcher in `devices/communication.yaml`.

La mappatura dei pacchetti è documentata nei commenti del dispatcher e nei rispettivi moduli. Il firmware del display non sostituisce il firmware dei nodi periferici.

### 4. Verificare l'hardware

Prima dell'alimentazione controllare:

- corrispondenza della scheda Waveshare V4;
- cablaggio e indirizzi I²C di GT911 e CH32V003;
- collegamenti del display e del touch;
- alimentazione e livelli logici;
- indirizzi MAC dei nodi ESP-NOW;
- indirizzi IP dei dispositivi Shelly.

I dettagli dei pin sono in `hardware.yaml`. Non usare questo file direttamente con una revisione Waveshare diversa senza prima verificare lo schema elettrico.

## Compilazione e caricamento

Dalla cartella del repository:

```bash
# Controllo della configurazione YAML/ESPHome
esphome config camper_main.yaml

# Compilazione firmware
esphome compile camper_main.yaml

# Caricamento via USB/seriale o tramite il metodo OTA configurato
esphome upload camper_main.yaml

# Log seriali/rete
esphome logs camper_main.yaml
```

Per il primo caricamento usare una connessione USB e selezionare la porta corretta quando richiesto. L'OTA richiede che il dispositivo sia già raggiungibile in rete e che la configurazione di sicurezza sia coerente.

La compilazione completa deve essere eseguita nell'ambiente locale: il solo controllo YAML non dimostra che il firmware sia compilabile né che funzioni correttamente sul dispositivo.

## Layout della navigazione

Le opzioni sono definite in `camper_main.yaml`:

```yaml
nav_layout: "auto"
nav_wide_ratio: "1.5"
ui_content_w: "480"
```

- `auto`: sceglie il layout in base al rapporto larghezza/altezza del display.
- `square`: forza la navbar inferiore.
- `wide`: forza i gruppi di navigazione laterali.
- `nav_wide_ratio`: soglia usata da `auto`.
- `ui_content_w`: larghezza di riferimento dell'area grafica centrale.

Il layout panoramico è una predisposizione software. Per una scheda 800×480 serve comunque un file hardware specifico con driver, pin e touch corretti; questo repository contiene la configurazione hardware Waveshare V4 480×480.

## Note e limitazioni conosciute

- I canali relè 5 (H2O) e 6 (gradino) sono attualmente segnaposto: le azioni scrivono nel log e non comandano un'uscita fisica.
- La pagina Truma è solo predisposta e non implementa ancora il controllo della Truma Combi/CP Plus.
- Il MAC Vevor è impostato a zero come segnaposto.
- I due IP Shelly nel file principale sono identici e vanno verificati.
- La configurazione non include il firmware dei nodi periferici ESP-NOW.
- Il layout 800×480 non è accompagnato da una configurazione hardware 800×480.
- Dopo il flash verificare touch, retroilluminazione, ricezione ESP-NOW, stato Shelly, memoria libera e fluidità LVGL.
- Consultare [`docs/ARCHITETTURA.md`](docs/ARCHITETTURA.md) per la descrizione delle modifiche strutturali e dei limiti delle verifiche riportate.

## Sicurezza

- Non esporre il web server o l'API direttamente su Internet.
- Usare una rete Wi-Fi protetta e password non predefinite.
- Non committare credenziali, chiavi API o MAC/IP che si desidera mantenere privati.
- Il web server usa autenticazione Digest con utente `admin`; modificare la password di esempio.
- Le comunicazioni ESP-NOW e i comandi dei nodi devono essere valutati nel contesto della propria installazione: non assumere che la presenza del Wi-Fi/API equivalga a una protezione end-to-end di ogni comando.


## Licenza
Questo progetto è rilasciato sotto licenza [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0).
È libero per uso personale, studio e modifiche hobbistiche; qualsiasi uso commerciale o vendita richiede un accordo separato.

## Licenza

Non è specificata una licenza in questo repository. Se il progetto viene pubblicato su GitHub, aggiungere un file `LICENSE` con la licenza scelta e verificare i termini di redistribuzione degli asset inclusi, in particolare del font Material Design Icons.
