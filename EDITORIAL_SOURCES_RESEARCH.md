# Ricerca fonti editoriali

Verifica effettuata il 12 dicembre 2026. Obiettivo: rafforzare i temi di etichettatura, confronto verificabile e acquisto consapevole, senza aggiungere feed che il workflow non riesce a leggere.

## Riferimenti ufficiali utilizzabili dagli editor

| Fonte primaria | Utilità editoriale | Stato d'integrazione |
| --- | --- | --- |
| [Commissione europea: Food Information to Consumers](https://food.ec.europa.eu/food-safety/labelling-and-nutrition/food-information-consumers-legislation_en) e [Regolamento (UE) n. 1169/2011](https://eur-lex.europa.eu/eli/reg/2011/1169/2018-01-01) | Requisiti informativi, evidenza degli allergeni, dichiarazione nutrizionale, origine per alcune categorie e vendite a distanza. Riferimento normativo per spiegare cosa può comunicare un'etichetta. | Riferimento editoriale; non è un feed e il workflow non ne acquisisce automaticamente il contenuto. |
| [Commissione europea: Nutrition and Health Claims](https://food.ec.europa.eu/food-safety/labelling-and-nutrition/nutrition-and-health-claims_en), [Registro UE dei claim](https://food.ec.europa.eu/food-safety/labelling-and-nutrition/nutrition-and-health-claims/eu-register-health-claims_en) e [download del registro](https://api.datalake.sante.service.ec.europa.eu/health-claims/download-eu-register?format=json&api-version=v2.0) | Verifica dello status dei claim e delle relative condizioni e restrizioni. La pagina del registro lo descrive come fonte informativa e indica che è aggiornato in seguito alle decisioni UE. L'endpoint di download ha restituito dati NDJSON, non una pagina HTML. | Fonte primaria molto pertinente per articoli sui claim, ma non compatibile direttamente con il collector RSS/Atom né con il lettore HTML. Servirebbe un adapter dedicato prima di usarla nel workflow automatico. |
| [CREA: Tabelle di composizione degli alimenti](https://www.crea.gov.it/-/tabella-di-composizione-degli-alimenti) e [portale AlimentiNUTrizione](https://www.alimentinutrizione.it/alimentinutrizione/tabelle-nutrizionali) | Dati di composizione per alimenti generici, utili come contesto nutrizionale e per chiarire che cosa rappresentano i valori medi. | Riferimento editoriale; non fornisce i dati di etichetta di uno specifico prodotto confezionato e non è un feed. Verificare metadati e unità della singola voce prima di un confronto. |

## Feed controllati e motivi per non aggiungerli

Il collector attuale legge RSS 2.0 e Atom con date per singolo elemento; il lettore delle fonti richiede una pagina HTML con contenuto principale identificabile e almeno 200 caratteri. I controlli sono stati effettuati con `bun run feeds:check` e richieste dirette agli endpoint.

| Fonte | Esito del controllo | Decisione |
| --- | --- | --- |
| [Ministero della Salute: richiami OSA](https://www.salute.gov.it/new/rss/RSS_avvisi_richiami_osa.xml) e [avvisi di sicurezza](https://www.salute.gov.it/new/rss/RSS_avvisi_sicurezza_alimentare.xml) | Entrambi gli URL hanno restituito HTTP 200 ma `text/html` con pagina di protezione Gcore, non XML; il catalogo ministeriale non è stato raggiungibile da questo ambiente. | Non aggiungere finché il runner GitHub non riesce a leggere gli XML e ad acquisire le pagine collegate. |
| [Commissione europea: consultazioni sulla sicurezza alimentare](https://food.ec.europa.eu/node/865/rss_en) | XML RSS valido, ma il feed era vuoto al controllo. | Non aggiungere finché non pubblica elementi utilizzabili. |
| [DG SANTE Newsroom](https://ec.europa.eu/newsroom/sante/feed?lang=en) | RSS valido con 100 elementi, ma prevalentemente su salute e politiche non alimentari. Le sole corrispondenze per termini alimentari erano su spreco alimentare e risalivano a ottobre, fuori dalla finestra di 30 giorni. | Non aggiungere: aumenterebbe rumore e competizione per il limite di candidati per editore. |
| [AGCM News](https://www.agcm.it/rss/atom-feed) | Il documento è RSS, con 14 elementi nel controllo. Gli item recenti erano prevalentemente estranei al cibo; inoltre le date hanno il formato non standard `2026-12-04T 10:00:00Z`, per cui `Date.parse` restituisce `NaN`. | Non aggiungere: bassa pertinenza osservata e date incompatibili senza una modifica specifica al parser. I casi AGCM su claim alimentari restano utili come fonti puntuali quando verificati individualmente. |
| [RASFF Italia](https://webgate.ec.europa.eu/rasff-window/backend/public/consumer/rss/5020/) | RSS valido e pertinente per allerte; i singoli elementi non espongono `pubDate` o `dc:date`, mentre la data di notifica è nel testo della descrizione. La pagina di dettaglio è una SPA senza articolo HTML riconoscibile dal lettore attuale. | Non aggiungere finché non esistono un parser della data RASFF e un lettore compatibile con la pagina/API ufficiale. |

## Raccomandazione

Le fonti più direttamente utili alle priorità editoriali sono il quadro FIC, il Registro UE dei claim e i dati CREA, ma sono riferimenti normativi o dataset, non flussi di notizie pronti per l'attuale pipeline. Sono stati aggiunti alle regole editoriali come strumenti di verifica, con il vincolo esplicito di non considerarli consultati automaticamente.

Per ampliare la generazione automatica senza degradare la qualità, il passo successivo dovrebbe essere un'integrazione mirata per il Registro UE dei claim e, dopo verifica dal runner, per i feed ministeriali. Non è stato aggiunto alcun nuovo feed alla configurazione: gli endpoint valutati non superano i requisiti tecnici o di pertinenza descritti sopra.
