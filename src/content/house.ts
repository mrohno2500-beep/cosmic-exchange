/** Names and destinations used by the header, the menu and the footer. */
export const house = {
  name: 'The Cosmic Exchange',
  line: 'Where the universe changes hands',
};

export interface Destination {
  id: string;
  label: string;
}

export const destinations: Destination[] = [
  { id: 'house', label: 'The house' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'hammer', label: 'The hammer' },
];

export const paddle: Destination = { id: 'paddle', label: 'Request a paddle' };
