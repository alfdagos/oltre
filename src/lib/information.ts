export type InformationPage = {
  slug: "disclaimer" | "correzioni-e-replica" | "trasparenza" | "privacy" | "contatti";
  title: string;
  description: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
  }>;
};

export const informationPages: InformationPage[] = [
  {
    slug: "disclaimer",
    title: "Disclaimer",
    description: "I limiti e la natura delle informazioni pubblicate da OLTRE.",
    sections: [
      {
        heading: "Informazione, non consulenza",
        paragraphs: [
          "Gli articoli di OLTRE hanno finalità informativa e non costituiscono consulenza medica, legale, nutrizionale o professionale.",
          "Per decisioni sulla salute o sull'alimentazione è necessario confrontarsi con autorità competenti e professionisti qualificati.",
        ],
      },
      {
        heading: "Contenuti dimostrativi",
        paragraphs: [
          "Alcuni contenuti attualmente presenti nel sito sono esempi editoriali dimostrativi. Sono chiaramente contrassegnati come tali e non devono essere interpretati come inchieste pubblicate.",
        ],
      },
    ],
  },
  {
    slug: "correzioni-e-replica",
    title: "Correzioni e replica",
    description: "Come segnalare un errore o chiedere una rettifica sui contenuti di OLTRE.",
    sections: [
      {
        heading: "Segnalazione degli errori",
        paragraphs: [
          "Ogni segnalazione deve indicare l'URL della pagina, il passaggio contestato e i documenti o collegamenti utili alla verifica.",
          "Una segnalazione non viene considerata come confermata o respinta fino al controllo della redazione.",
        ],
      },
      {
        heading: "Diritto di replica",
        paragraphs: [
          "Soggetti citati che ritengano inesatte o incomplete le informazioni pubblicate possono chiedere una replica documentata.",
          "Le richieste verranno valutate distinguendo tra correzione fattuale, integrazione di una replica aziendale e contestazione del giudizio editoriale.",
          "Il responsabile della valutazione e i tempi ufficiali di risposta saranno indicati prima del lancio pubblico.",
        ],
      },
    ],
  },
  {
    slug: "trasparenza",
    title: "Trasparenza",
    description:
      "Indipendenza editoriale, finanziamenti e relazioni con soggetti dell'industria alimentare.",
    sections: [
      {
        heading: "Indipendenza editoriale",
        paragraphs: [
          "OLTRE distingue fatti, fonti, opinioni e contenuti promozionali. Gli articoli informativi devono riportare la fonte originale e il relativo editore.",
          "Un marchio o un'azienda vengono nominati solo quando ciò è pertinente e supportato da una fonte verificabile.",
        ],
      },
      {
        heading: "Affiliazioni e sponsorizzazioni",
        paragraphs: [
          "Al momento il progetto non dichiara affiliazioni commerciali, sponsorizzazioni o contenuti a pagamento.",
          "Qualsiasi rapporto retribuito introdotto in futuro dovrà essere separato chiaramente dai contenuti editoriali e identificato nella pagina interessata.",
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy",
    description: "Informazioni provvisorie sul trattamento dei dati legato alla visita del sito.",
    sections: [
      {
        heading: "Natura del sito",
        paragraphs: [
          "OLTRE è un sito editoriale statico. La ricerca degli articoli avviene nel browser: non viene inviato al progetto un database delle ricerche effettuate.",
          "Il sito può essere ospitato su GitHub Pages, il cui fornitore potrebbe registrare dati tecnici di accesso secondo le proprie condizioni e informative.",
        ],
      },
      {
        heading: "Cookie e servizi esterni",
        paragraphs: [
          "Non sono attualmente integrate funzionalità di profilazione o tracciamento pubblicitario.",
          "Il sito carica font da Google Fonts e può pertanto stabilire connessioni verso quel servizio. L'elenco definitivo dei cookie e dei servizi esterni verrà pubblicato prima del lancio pubblico.",
        ],
      },
      {
        heading: "Dati da completare",
        paragraphs: [
          "Titolare del trattamento, responsabile del progetto, base giuridica, diritti dell'interessato e recapiti ufficiali devono essere inseriti dopo la scelta degli incarichi editoriali e amministrativi.",
        ],
      },
    ],
  },
  {
    slug: "contatti",
    title: "Contatti",
    description: "Recapiti ufficiali e canali di segnalazione per il progetto OLTRE.",
    sections: [
      {
        heading: "Canali ufficiali",
        paragraphs: [
          "Segnalazioni tecniche relative al sito possono essere aperte nel repository pubblico del progetto su GitHub.",
          "Segnalazioni editoriali, richieste di correzione e istanze di replica richiedono un recapito dedicato, che verrà pubblicato prima del lancio pubblico.",
        ],
      },
      {
        heading: "Informazioni da definire",
        paragraphs: [
          "Prima della pubblicazione ufficiale saranno inseriti responsabile editoriale, indirizzo email, eventuale sede o altri recapiti ammessi dal progetto.",
        ],
      },
    ],
  },
];
