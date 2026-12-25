// Fills the database with FAKE demo data across all areas of Nagpur
// (Central, West, East, North, South, and industrial belts).
// Coordinates are approximate. Run: npm run seed
import 'dotenv/config';
import dns from 'node:dns';
if (process.env.USE_PUBLIC_DNS === 'true') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Part from './models/Part.js';
import Request from './models/Request.js';
import Response from './models/Response.js';
import BlindMatch from './models/BlindMatch.js';
import Notification from './models/Notification.js';

const PASSWORD = 'demo1234';

const users = [
  // factories / workshops across Nagpur (the ones who get stuck)
  { name: 'Rakesh Patil', businessName: 'Patil Auto Components', email: 'factory1@demo.com', role: 'factory', area: 'Hingna MIDC', lat: 21.115, lng: 78.981 },
  { name: 'Sunita Rao', businessName: 'Rao Packaging Industries', email: 'factory2@demo.com', role: 'factory', area: 'Butibori MIDC', lat: 20.934, lng: 79.002 },
  { name: 'Imran Sheikh', businessName: 'Sheikh Steel Works', email: 'factory3@demo.com', role: 'factory', area: 'MIHAN', lat: 21.058, lng: 79.028 },
  { name: 'Anil Deshmukh', businessName: 'Deshmukh Food Processing', email: 'factory4@demo.com', role: 'factory', area: 'Kalamna Market', lat: 21.161, lng: 79.163 },
  { name: 'Meera Joshi', businessName: 'Joshi Fabrication & Works', email: 'factory5@demo.com', role: 'factory', area: 'Kalmeshwar', lat: 21.232, lng: 78.920 },
  { name: 'Sanjay Kale', businessName: 'Kale Plastics & Moulds', email: 'factory6@demo.com', role: 'factory', area: 'Kamptee', lat: 21.214, lng: 79.200 },
  // suppliers: city dealers, wholesale markets, repair shops & surplus across Nagpur
  { name: 'Vikas Jain', businessName: 'Jain Bearing House', email: 'supplier1@demo.com', role: 'supplier', area: 'Hingna MIDC', lat: 21.112, lng: 78.985, isHub: true },
  { name: 'Mohan Gupta', businessName: 'Gupta Industrial Traders', email: 'supplier2@demo.com', role: 'supplier', area: 'Gandhibagh', lat: 21.151, lng: 79.103, isHub: true },
  { name: 'Prakash Wagh', businessName: 'Wagh Hydraulics & Pneumatics', email: 'supplier3@demo.com', role: 'supplier', area: 'Butibori MIDC', lat: 20.940, lng: 79.006 },
  { name: 'Salim Khan', businessName: 'Khan Motor Rewinding & Repairs', email: 'supplier4@demo.com', role: 'supplier', area: 'MIHAN', lat: 21.055, lng: 79.032 },
  { name: 'Deepa Kulkarni', businessName: 'Kulkarni Electricals', email: 'supplier5@demo.com', role: 'supplier', area: 'Sitabuldi', lat: 21.147, lng: 79.086 },
  { name: 'Ramesh Thakur', businessName: 'Thakur Machine Spares', email: 'supplier6@demo.com', role: 'supplier', area: 'Itwari', lat: 21.153, lng: 79.110 },
  { name: 'Neha Bhoyar', businessName: 'Bhoyar Automation Surplus', email: 'supplier7@demo.com', role: 'supplier', area: 'Lakadganj', lat: 21.151, lng: 79.126 },
  { name: 'Ganesh Mate', businessName: 'Mate Tools & Fasteners', email: 'supplier8@demo.com', role: 'supplier', area: 'Dharampeth', lat: 21.139, lng: 79.062 },
  { name: 'Ashok Tiwari', businessName: 'Tiwari Belt & Bearing Co.', email: 'supplier9@demo.com', role: 'supplier', area: 'Wardhaman Nagar', lat: 21.150, lng: 79.134 },
  { name: 'Farhan Ali', businessName: 'Ali Auto & Spares Depot', email: 'supplier10@demo.com', role: 'supplier', area: 'Wadi', lat: 21.148, lng: 78.975 },
  { name: 'Pooja Sawant', businessName: 'Sawant Control Panels', email: 'supplier11@demo.com', role: 'supplier', area: 'Manish Nagar', lat: 21.093, lng: 79.074 },
  { name: 'Rajendra Meshram', businessName: 'Meshram Engineering Hardware', email: 'supplier12@demo.com', role: 'supplier', area: 'Mankapur', lat: 21.186, lng: 79.081 },
  { name: 'Kiran Bawankar', businessName: 'Bawankar Industrial Surplus', email: 'supplier13@demo.com', role: 'supplier', area: 'Besa', lat: 21.086, lng: 79.090 },
  { name: 'Nitin Agrawal', businessName: 'Agrawal Mill Stores', email: 'supplier14@demo.com', role: 'supplier', area: 'Koradi', lat: 21.238, lng: 79.113 },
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
  await Promise.all([
    User.deleteMany(),
    Part.deleteMany(),
    Request.deleteMany(),
    Response.deleteMany(),
    BlindMatch.deleteMany(),
    Notification.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const created = await User.insertMany(
    users.map((u, i) => ({
      name: u.name, businessName: u.businessName, email: u.email, role: u.role, area: u.area,
      phone: `98900000${String(10 + i).padStart(2, '0')}`, passwordHash,
      location: { lat: u.lat, lng: u.lng },
      isHub: Boolean(u.isHub),
    }))
  );

  // Every supplier stocks 7 parts, spread across the catalogue; factories keep a little surplus.
  const parts = [];
  created.forEach((u, i) => {
    const count = u.role === 'supplier' ? 7 : 2;
    for (let k = 0; k < count; k++) {
      const item = catalogue[(i * 3 + k) % catalogue.length];
      // Mark factory2's seeded PRX-M18 as private/blind for the Blind Match demo.
      const isFactory2Sensor = u.email === 'factory2@demo.com' && item.pn === 'PRX-M18';
      parts.push({
        owner: u._id,
        name: item.names[(i + k) % item.names.length],
        partNumber: item.pn,
        category: item.cat,
        quantity: isFactory2Sensor ? 6 : 2 + ((i * 7 + k * 5) % 30),
        condition: (i + k) % 5 === 0 ? 'used' : 'new',
        price: Math.round(item.price * (0.9 + ((i + k) % 5) * 0.05)),
        visibility: isFactory2Sensor ? 'blind' : 'public',
      });
    }
  });

  // Add private (blind) surplus stock on factory2, factory3, and factory4 for Blind Match demos.
  const byEmail = new Map(created.map((u) => [u.email, u]));
  const blindDemoStock = [
    { email: 'factory2@demo.com', name: 'Bearing 6204 2RS', partNumber: '6204-2RS', category: 'Bearings', quantity: 8, condition: 'new', price: 175 },
    { email: 'factory3@demo.com', name: 'Proximity Sensor M18', partNumber: 'PRX-M18', category: 'Sensors', quantity: 5, condition: 'new', price: 920 },
    { email: 'factory3@demo.com', name: 'Ball Bearing 6204', partNumber: '6204-2RS', category: 'Bearings', quantity: 10, condition: 'used', price: 150 },
    { email: 'factory4@demo.com', name: 'M18 prox sensor', partNumber: 'PRX-M18', category: 'Sensors', quantity: 7, condition: 'new', price: 980 },
    { email: 'factory4@demo.com', name: '6204 brg', partNumber: '6204-2RS', category: 'Bearings', quantity: 4, condition: 'refurbished', price: 160 },
  ];
  for (const row of blindDemoStock) {
    const owner = byEmail.get(row.email);
    if (!owner) continue;
    parts.push({
      owner: owner._id,
      name: row.name,
      partNumber: row.partNumber,
      category: row.category,
      quantity: row.quantity,
      condition: row.condition,
      price: row.price,
      visibility: 'blind',
    });
  }

  await Part.insertMany(parts);

  // Open requests across Nagpur so the supplier inbox isn't empty at demo start.
  const f1 = created.find((u) => u.email === 'factory1@demo.com');
  const f4 = created.find((u) => u.email === 'factory4@demo.com');
  await Request.insertMany([
    {
      requester: f1._id, partName: 'Proximity Sensor M18', partNumber: 'PRX-M18', quantity: 2,
      urgency: 'critical', note: 'Conveyor line stopped, need today', neededBy: new Date(Date.now() + 6 * 3600 * 1000),
    },
    {
      requester: f4._id, partName: 'Bearing 6204 2RS', partNumber: '6204-2RS', quantity: 4,
      urgency: 'high', note: 'Packaging unit shaft bearing failed near Kalamna', neededBy: new Date(Date.now() + 12 * 3600 * 1000),
    },
  ]);

  console.log(`Seeded ${created.length} users (${created.filter((u) => u.isHub).length} hubs) and ${parts.length} parts (${parts.filter((p) => p.visibility === 'blind').length} blind) across Nagpur.`);
  console.log(`Demo logins (password: ${PASSWORD}): factory1@demo.com ... factory6@demo.com, supplier1@demo.com ... supplier14@demo.com`);
  await mongoose.disconnect();
}

seed().catch((e) => { console.error(e); process.exit(1); });
