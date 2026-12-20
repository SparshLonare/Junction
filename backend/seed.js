// Fills the database with FAKE demo data around Hingna, Butibori and MIHAN (Nagpur).
// Coordinates are approximate. Run: npm run seed
import 'dotenv/config';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Part from './models/Part.js';
import Request from './models/Request.js';
import Response from './models/Response.js';

const PASSWORD = 'demo1234';

const users = [
  // factories (the ones who get stuck)
  { name: 'Rakesh Patil', businessName: 'Patil Auto Components', email: 'factory1@demo.com', role: 'factory', area: 'Hingna MIDC', lat: 21.092, lng: 78.985 },
  { name: 'Sunita Rao', businessName: 'Rao Packaging Industries', email: 'factory2@demo.com', role: 'factory', area: 'Butibori MIDC', lat: 20.97, lng: 78.93 },
  { name: 'Imran Sheikh', businessName: 'Sheikh Steel Works', email: 'factory3@demo.com', role: 'factory', area: 'MIHAN', lat: 21.03, lng: 79.03 },
  { name: 'Anil Deshmukh', businessName: 'Deshmukh Food Processing', email: 'factory4@demo.com', role: 'factory', area: 'Hingna MIDC', lat: 21.098, lng: 78.995 },
  // suppliers: dealers, repair shops, neighbouring factories with surplus
  { name: 'Vikas Jain', businessName: 'Jain Bearing House', email: 'supplier1@demo.com', role: 'supplier', area: 'Hingna MIDC', lat: 21.089, lng: 78.99 },
  { name: 'Mohan Gupta', businessName: 'Gupta Industrial Traders', email: 'supplier2@demo.com', role: 'supplier', area: 'Hingna Road', lat: 21.105, lng: 79.0 },
  { name: 'Prakash Wagh', businessName: 'Wagh Hydraulics & Pneumatics', email: 'supplier3@demo.com', role: 'supplier', area: 'Butibori MIDC', lat: 20.975, lng: 78.94 },
  { name: 'Salim Khan', businessName: 'Khan Motor Rewinding & Repairs', email: 'supplier4@demo.com', role: 'supplier', area: 'MIHAN', lat: 21.035, lng: 79.04 },
  { name: 'Deepa Kulkarni', businessName: 'Kulkarni Electricals', email: 'supplier5@demo.com', role: 'supplier', area: 'Hingna MIDC', lat: 21.095, lng: 78.975 },
  { name: 'Ramesh Thakur', businessName: 'Thakur Machine Spares', email: 'supplier6@demo.com', role: 'supplier', area: 'Butibori MIDC', lat: 20.965, lng: 78.925 },
  { name: 'Neha Bhoyar', businessName: 'Bhoyar Automation Surplus', email: 'supplier7@demo.com', role: 'supplier', area: 'MIHAN', lat: 21.025, lng: 79.02 },
  { name: 'Ganesh Mate', businessName: 'Mate Tools & Fasteners', email: 'supplier8@demo.com', role: 'supplier', area: 'Hingna MIDC', lat: 21.101, lng: 78.98 },
];

// Same part, written the messy way real stock sheets are.
const catalogue = [
  { pn: '6204-2RS', cat: 'Bearings', names: ['Bearing 6204 2RS', '6204 brg', 'Ball Bearing 6204'], price: 180 },
  { pn: '6305-ZZ', cat: 'Bearings', names: ['Bearing 6305 ZZ', '6305 bearing', 'Deep Groove Ball Bearing 6305'], price: 320 },
  { pn: 'B-52', cat: 'Belts', names: ['V Belt B52', 'B-52 vee belt', 'Vbelt B 52'], price: 260 },
  { pn: 'SPA-1500', cat: 'Belts', names: ['SPA 1500 Belt', 'Wedge Belt SPA1500', 'SPA1500 belt'], price: 410 },
  { pn: 'PRX-M18', cat: 'Sensors', names: ['Proximity Sensor M18', 'M18 prox sensor', 'Inductive Proximity Switch M18'], price: 950 },
  { pn: 'PHO-E3Z', cat: 'Sensors', names: ['Photoelectric Sensor E3Z', 'E3Z photo sensor', 'Photo Sensor Omron E3Z'], price: 1400 },
  { pn: 'SOL-5/2-24V', cat: 'Valves', names: ['Solenoid Valve 5/2 24V', '5/2 solenoid valve DC24', 'Pneumatic Solenoid 5 2 24VDC'], price: 1850 },
  { pn: 'CYL-32X100', cat: 'Pneumatics', names: ['Pneumatic Cylinder 32x100', 'Air Cylinder 32 x 100', 'Cylinder 32/100'], price: 2300 },
  { pn: 'CNT-LC1D09', cat: 'Electrical', names: ['Contactor LC1D09', 'LC1D09 contactor 9A', 'Power Contactor 9A'], price: 1100 },
  { pn: 'MCB-C16', cat: 'Electrical', names: ['MCB C16 1 Pole', 'C16 MCB', 'Miniature Circuit Breaker 16A'], price: 240 },
  { pn: 'OS-35X52X7', cat: 'Seals', names: ['Oil Seal 35x52x7', 'Oil seal 35 52 7', 'Shaft Seal 35x52x7'], price: 90 },
  { pn: 'CPL-L100', cat: 'Couplings', names: ['Jaw Coupling L100', 'L100 coupling', 'Spider Coupling L-100'], price: 780 },
  { pn: 'HYD-HOSE-1/2', cat: 'Hydraulics', names: ['Hydraulic Hose 1/2 inch', 'Hyd hose 1/2"', 'High Pressure Hose 12mm'], price: 650 },
  { pn: 'MOT-1HP-4P', cat: 'Motors', names: ['Motor 1HP 4 Pole', '1 HP induction motor 1440rpm', 'Electric Motor 0.75kW 4P'], price: 6800 },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany(), Part.deleteMany(), Request.deleteMany(), Response.deleteMany()]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const created = await User.insertMany(
    users.map((u, i) => ({
      name: u.name, businessName: u.businessName, email: u.email, role: u.role, area: u.area,
      phone: `98900000${String(10 + i).padStart(2, '0')}`, passwordHash,
      location: { lat: u.lat, lng: u.lng },
    }))
  );

  // Every supplier stocks 7 parts, spread across the catalogue; factories keep a little surplus.
  const parts = [];
  created.forEach((u, i) => {
    const count = u.role === 'supplier' ? 7 : 2;
    for (let k = 0; k < count; k++) {
      const item = catalogue[(i * 3 + k) % catalogue.length];
      parts.push({
        owner: u._id,
        name: item.names[(i + k) % item.names.length],
        partNumber: item.pn,
        category: item.cat,
        quantity: 2 + ((i * 7 + k * 5) % 30),
        condition: (i + k) % 5 === 0 ? 'used' : 'new',
        price: Math.round(item.price * (0.9 + ((i + k) % 5) * 0.05)),
      });
    }
  });
  await Part.insertMany(parts);

  // One open critical request so the supplier inbox isn't empty at demo start.
  const f1 = created.find((u) => u.email === 'factory1@demo.com');
  await Request.create({
    requester: f1._id, partName: 'Proximity Sensor M18', partNumber: 'PRX-M18', quantity: 2,
    urgency: 'critical', note: 'Conveyor line stopped, need today', neededBy: new Date(Date.now() + 6 * 3600 * 1000),
  });

  console.log(`Seeded ${created.length} users and ${parts.length} parts.`);
  console.log(`Demo logins (password: ${PASSWORD}): factory1@demo.com ... factory4@demo.com, supplier1@demo.com ... supplier8@demo.com`);
  await mongoose.disconnect();
}

seed().catch((e) => { console.error(e); process.exit(1); });
