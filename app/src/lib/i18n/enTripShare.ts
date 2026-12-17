import type { frTripShare } from './frTripShare';

export const enTripShare: Record<keyof typeof frTripShare, string> = {
  'tripShare.open': 'Share with my friends',
  'tripShare.title': 'Share “{name}”',
  'tripShare.intro':
    'Your friends will see the ticked places and, if you want, the path. Never the times. The start and end of the path are cut short so they do not show where you set off from.',
  'tripShare.route': 'The path',
  'tripShare.routeHint': '{distance}, cut around your private areas',
  'tripShare.routeEmpty': 'Nothing left to show once cut',
  'tripShare.places': 'The places',
  'tripShare.private': 'In one of your private areas: never shared.',
  'tripShare.zonesTitle': 'Places to hide',
  'tripShare.zonesHint': 'The path is cut near your home, your work, the kids’ school.',
  'tripShare.zone': '{size} m area',
  'tripShare.zoneDelete': 'Remove',
  'tripShare.hideHere': 'Hide where I am now',
  'tripShare.noZone': 'I have no place to hide on this trip',
  'tripShare.summary': 'Your friends will see {places} places · {route}',
  'tripShare.summaryNoRoute': 'no path',
  'tripShare.publish': 'Share',
  'tripShare.needPlace': 'Tick at least one place.',
  'tripShare.needZone': 'Hide a place, or tick the box above.',
  'tripShare.signIn': 'Sign in from Me to share.',
  'tripShare.done': 'Shared: your friends will find it in Outings, Walks.',
  'tripShare.close': 'Close',
};
