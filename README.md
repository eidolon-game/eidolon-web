# EIDOLON · Prima Discesa

**Prototipo web** per un giocatore. Accompagna Kael nella sua prima missione per la Gilda. Segui le fiamme attraverso le Catacombe, affronta due Striscianti e trova la scala per Valdris.

[Gioca nel browser](https://eidolon-game.github.io/eidolon-web/)

| Azione | Tastiera e mouse | Touch |
| --- | --- | --- |
| Muoviti | WASD o frecce | Leva sinistra |
| Attacca | Spazio o clic sinistro, anche tenuto | Colpisci |
| Schiva | Maiusc, Q o clic destro | Schiva |
| Interagisci | E | Pulsante contestuale |
| Pausa e comandi | Esc | Pausa |
| Riprendi dal checkpoint | R | Menu pausa |

Italiano e inglese, sottotitoli, avvisi visivi e movimento ridotto. Audio sintetico facoltativo. I checkpoint durano fino a quando la pagina resta aperta. Il combattimento richiede la vista. Nessun supporto per controller.

## Esecuzione locale

Usa un browser moderno con Canvas 2D, WebP, Pointer Events e dialoghi HTML. Scarica `index.html` e aprilo nel browser. Se i file locali sono bloccati, copia il file in una cartella vuota, esegui da lì `python3 -m http.server 4173 --bind 127.0.0.1` e apri [la pagina locale](http://127.0.0.1:4173/). Tutte le risorse sono integrate nel file. Il gioco funziona senza backend, telemetria o servizi di terzi.

## Distribuzione

Questo repository contiene la versione autonoma già costruita. Il [workflow](.github/workflows/pages.yml) verifica l’elenco dei file, la sintassi JavaScript e il digest SHA-256. L’artefatto è una copia identica del solo HTML. Le pull request eseguono le verifiche. Per una pubblicazione seleziona **Actions → Prima Discesa → Run workflow → main**. Il test finale confronta il sito con il file approvato e completa la partita in Chrome su desktop e con touch emulato. La pubblicazione è separata dal test finale, quindi in caso di errore controlla entrambi gli esiti.

SHA-256 di `index.html` — `72c18862a7fa5b24ab039decb51623be0a0d0efde28ba30737f36ab5591801de`

## Diritti

© 2026 titolari dei diritti di EIDOLON. Tutti i diritti riservati. Immagini originali create per l’estratto con OpenAI ImageGen. Personaggi, animazioni, effetti e audio generati nel codice. Nessun asset della build Unreal. Le dipendenze per i test e le azioni GitHub conservano le proprie licenze e restano fuori dal sito.
