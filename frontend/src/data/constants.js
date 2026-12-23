export const ROUTES = [
  {
    id: 'vskp-bza',
    name: 'Visakhapatnam – Vijayawada',
    code: 'VSKP–BZA',
    stations: [
      'Visakhapatnam',
      'Anakapalle',
      'Tuni',
      'Samalkot',
      'Rajahmundry',
      'Eluru',
      'Vijayawada',
    ],
    segmentMinutes: [32, 48, 42, 40, 58, 48],
    junctionCongestion: [0.4, 0.2, 0.9, 1.1, 0.6, 1.0],
  },
  {
    id: 'bza-tpty',
    name: 'Vijayawada – Tirupati',
    code: 'BZA–TPTY',
    stations: [
      'Vijayawada',
      'Tenali',
      'Ongole',
      'Nellore',
      'Gudur',
      'Renigunta',
      'Tirupati',
    ],
    segmentMinutes: [30, 82, 78, 36, 66, 18],
    junctionCongestion: [0.8, 0.5, 0.7, 1.2, 1.0, 0.3],
  },
]

export const TRAIN_TYPES = ['Express / Superfast', 'Passenger / Local']

export const WEATHER_OPTIONS = ['Clear', 'Cloudy', 'Rain', 'Heavy Rain / Fog']

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export const PEAK_HOURS = new Set([7, 8, 9, 10, 17, 18, 19, 20, 21])
export const WEEKEND_DAYS = new Set(['Saturday', 'Sunday'])

export const DEMO_TRAINS = [
  {
    train_number: '12801',
    train_name: 'Purushottam Express',
    route_id: 'vskp-bza',
    train_type: 'Express / Superfast',
    last_station: 'Samalkot',
    current_delay: 24,
    weather: 'Rain',
    day_of_week: 'Friday',
    departure_hour: 18,
  },
  {
    train_number: '17240',
    train_name: 'Simhadri Express',
    route_id: 'vskp-bza',
    train_type: 'Express / Superfast',
    last_station: 'Anakapalle',
    current_delay: 12,
    weather: 'Clear',
    day_of_week: 'Wednesday',
    departure_hour: 8,
  },
  {
    train_number: '67294',
    train_name: 'VSKP–BZA MEMU Passenger',
    route_id: 'vskp-bza',
    train_type: 'Passenger / Local',
    last_station: 'Tuni',
    current_delay: 19,
    weather: 'Heavy Rain / Fog',
    day_of_week: 'Sunday',
    departure_hour: 19,
  },
  {
    train_number: '12798',
    train_name: 'Venkatadri Express',
    route_id: 'bza-tpty',
    train_type: 'Express / Superfast',
    last_station: 'Ongole',
    current_delay: 34,
    weather: 'Heavy Rain / Fog',
    day_of_week: 'Saturday',
    departure_hour: 20,
  },
  {
    train_number: '12710',
    train_name: 'Simhapuri SF Express',
    route_id: 'bza-tpty',
    train_type: 'Express / Superfast',
    last_station: 'Nellore',
    current_delay: 8,
    weather: 'Cloudy',
    day_of_week: 'Tuesday',
    departure_hour: 14,
  },
  {
    train_number: '07505',
    train_name: 'Tenali–Gudur Passenger',
    route_id: 'bza-tpty',
    train_type: 'Passenger / Local',
    last_station: 'Tenali',
    current_delay: 16,
    weather: 'Rain',
    day_of_week: 'Monday',
    departure_hour: 9,
  },
]

export const IRCTC_PNR_URL = 'https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html'

export function formatHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`
}
