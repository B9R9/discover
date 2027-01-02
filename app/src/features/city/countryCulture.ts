import type { CountryId } from './destinations';

export interface CultureTip {
  id: string;
  title: { fr: string; en: string; fi: string };
  text: { fr: string; en: string; fi: string };
}

export interface CountryCulture {
  countryId: CountryId;
  headline: { fr: string; en: string; fi: string };
  tips: CultureTip[];
}

export const COUNTRY_CULTURE: Record<CountryId, CountryCulture> = {
  finland: {
    countryId: 'finland',
    headline: {
      fr: 'Clés culturelles : survivre (et briller) en Finlande',
      en: 'Local keys: thrive in Finland',
      fi: 'Kulttuurivinkit: arjen tavat Suomessa',
    },
    tips: [
      {
        id: 'fi-silence',
        title: {
          fr: 'Le silence est un compliment',
          en: 'Silence is golden',
          fi: 'Hiljaisuus on ystävällisyyttä',
        },
        text: {
          fr: 'Pas besoin de meubler chaque blanc dans le bus ou le sauna : un silence calme veut juste dire qu’on est bien ensemble.',
          en: 'No need to fill every quiet pause on the bus or in the sauna—a calm silence is comfortable here.',
          fi: 'Hiljaisuus ei ole vaivaannuttavaa, vaan merkki rauhasta ja kunnioituksesta.',
        },
      },
      {
        id: 'fi-sauna',
        title: { fr: 'Étiquette du sauna', en: 'Sauna etiquette', fi: 'Saunaetiketti' },
        text: {
          fr: 'Douche avant d’entrer, on s’assoit sur une serviette/peflet, et on demande avant de jeter de l’eau (« löyly ») sur les pierres.',
          en: 'Shower before entering, sit on a towel, and ask before throwing extra water on the stones.',
          fi: 'Peseydy ensin, käytä laudeliinaa ja kysy ennen kuin heität lisää löylyä.',
        },
      },
      {
        id: 'fi-shoes',
        title: { fr: 'Chaussures à la porte', en: 'Shoes off inside', fi: 'Kengät pois eteisessä' },
        text: {
          fr: 'Chez quelqu’un, on retire toujours ses chaussures dans l’entrée (pensez aux chaussettes sans trous !).',
          en: 'Always take your shoes off inside a Finnish home—check your socks beforehand!',
          fi: 'Sisällä kodeissa riisutaan aina kengät eteiseen.',
        },
      },
      {
        id: 'fi-nature',
        title: {
          fr: 'Droit de nature (Jokamiehenoikeus)',
          en: 'Everyman’s Right',
          fi: 'Jokaisenoikeudet',
        },
        text: {
          fr: 'Cueillir des myrtilles et marcher en forêt est libre presque partout tant qu’on respecte les jardins et la nature.',
          en: 'Foraging berries and roaming forests is free almost everywhere as long as you leave no trace.',
          fi: 'Marjastaminen ja luonnossa liikkuminen on vapaata, kunhan et jätä jälkiä.',
        },
      },
    ],
  },
  france: {
    countryId: 'france',
    headline: {
      fr: 'Clés culturelles : les petits codes français',
      en: 'Local keys: everyday French codes',
      fi: 'Kulttuurivinkit: arjen tavat Ranskassa',
    },
    tips: [
      {
        id: 'fr-bonjour',
        title: {
          fr: 'Le « Bonjour » magique',
          en: 'Always start with Bonjour',
          fi: 'Aina ensin Bonjour',
        },
        text: {
          fr: 'En entrant dans une boulangerie ou un café, un simple « Bonjour » ouvre littéralement toutes les portes.',
          en: 'Greeting staff with “Bonjour” before asking anything transforms every interaction.',
          fi: 'Tervehdi aina ensin sanomalla ”Bonjour” – se avaa oven ystävälliseen palveluun.',
        },
      },
      {
        id: 'fr-carafe',
        title: {
          fr: 'Carafe d’eau & pain compris',
          en: 'Free tap water & bread',
          fi: 'Ilmainen vesikannu ja leipä',
        },
        text: {
          fr: 'Au restaurant, demander « une carafe d’eau » est parfaitement normal et gratuit, tout comme la corbeille de pain.',
          en: 'Asking for a “carafe d’eau” (tap water) at restaurants is completely normal and free.',
          fi: 'Ravintolassa vesijohtovesi (carafe d’eau) ja leipä ovat aina ilmaisia.',
        },
      },
      {
        id: 'fr-markets',
        title: { fr: 'Le rythme des marchés', en: 'Market timing', fi: 'Torien rytmi' },
        text: {
          fr: 'La plupart des marchés de quartier sont animés le matin (fermés le lundi) et plient boutique vers 13 h–14 h.',
          en: 'Most neighbourhood markets peak in the morning (closed Mondays) and pack up around 1–2 pm.',
          fi: 'Useimmat torit ovat vilkkaimmillaan aamupäivällä ja sulkeutuvat iltapäivällä.',
        },
      },
    ],
  },
  usa: {
    countryId: 'usa',
    headline: {
      fr: 'Clés culturelles : réflexes de New York',
      en: 'Local keys: New York essentials',
      fi: 'Kulttuurivinkit: New Yorkin tavat',
    },
    tips: [
      {
        id: 'us-tipping',
        title: {
          fr: 'Le pourboire (18–22 %)',
          en: 'Tipping culture (18–22%)',
          fi: 'Tippaaminen (18–22 %)',
        },
        text: {
          fr: 'Au restaurant ou au bar, le service n’est pas inclus dans le prix affiché : on ajoute généralement 18 à 22 %.',
          en: 'Service isn’t included in menu prices—leaving 18–22% for table service is standard.',
          fi: 'Palvelu ei kuulu hintoihin – ravintolassa jätetään yleensä 18–22 % tippi.',
        },
      },
      {
        id: 'us-sidewalk',
        title: {
          fr: 'Le code du trottoir & du métro',
          en: 'Sidewalk & subway flow',
          fi: 'Kävely- ja metrotavat',
        },
        text: {
          fr: 'On ne s’arrête jamais net au milieu du trottoir pour regarder sa carte : on se décale sur le bord comme une voiture qui se gare.',
          en: 'Step to the side of the pavement before checking your map, and check whether your subway line is Express or Local!',
          fi: 'Siirry sivuun jalkakäytävältä karttaa katsoessasi ja tarkista, onko metro Express vai Local.',
        },
      },
    ],
  },
};
