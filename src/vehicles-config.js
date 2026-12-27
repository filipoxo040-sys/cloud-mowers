export const VEHICLES = {
  cloudhopper: {
    id: 'cloudhopper', name: 'Cloudhopper Mk.I', price: 45_000, gate: 'meadows',
    description: 'A balanced traditional lawn tractor.',
    speed: 8.5, acceleration: 5.5, handling: 0.9, cutWidth: 3.2, cutPower: 0.9,
    fuel: 100, groundDrain: 0.32, flightDrain: 0.72, liftDrain: 0.95,
    flight: 7.5, style: 'tractor', colors: [0x2d7d46, 0x15191a, 0xffd36a],
  },
  mowhawk: {
    id: 'mowhawk', name: 'Mowhawk GT', price: 95_000, gate: 'candy',
    description: 'An aggressive racing lawn tractor.',
    speed: 12, acceleration: 8, handling: 1.15, cutWidth: 3.4, cutPower: 1.05,
    fuel: 90, groundDrain: 0.42, flightDrain: 0.82, liftDrain: 1.05,
    flight: 9.2, style: 'racer', colors: [0xc93434, 0x17171d, 0xe8e8ed],
  },
  thundertread: {
    id: 'thundertread', name: 'Thundertread 4x4', price: 240_000, gate: 'storm',
    description: 'A heavy-duty industrial mowing tractor.',
    speed: 7.5, acceleration: 7.2, handling: 0.65, cutWidth: 4.2, cutPower: 1.35,
    fuel: 160, groundDrain: 0.55, flightDrain: 1.05, liftDrain: 1.25,
    flight: 8.5, style: 'heavy', colors: [0xe67d26, 0x202225, 0x72777d],
  },
  frostbite: {
    id: 'frostbite', name: 'Frostbite Harvester', price: 520_000, gate: 'frost',
    description: 'A wide-cutting ice specialist.',
    speed: 9.2, acceleration: 6.5, handling: 1.05, cutWidth: 5.2, cutPower: 1.25,
    fuel: 140, groundDrain: 0.38, flightDrain: 0.68, liftDrain: 0.88,
    flight: 10.5, style: 'ice', colors: [0x74d7ef, 0xeafcff, 0x5d88ad],
  },
  nebula: {
    id: 'nebula', name: 'Nebula Mower-X', price: 1_100_000, gate: 'space',
    description: 'The ultimate cosmic mowing machine.',
    speed: 11.5, acceleration: 9.5, handling: 1.35, cutWidth: 5.8, cutPower: 1.65,
    fuel: 210, groundDrain: 0.48, flightDrain: 0.72, liftDrain: 0.92,
    flight: 13, style: 'cosmic', colors: [0x7347d8, 0x17204a, 0x54d8ff],
  },
};

export const VEHICLE_REFUEL_PRICE = 180;
export const WORKSHOP_PRICES = { engine: 35_000, deck: 40_000, tank: 45_000, flight: 50_000, handling: 30_000 };
export const WORKSHOP_MAX = { engine: 3, deck: 3, tank: 3, flight: 3, handling: 3 };
