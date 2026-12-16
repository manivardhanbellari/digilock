import {
  BadgeIndianRupee, Baby, BookOpen, Camera, Car, CarFront, CreditCard, FileCheck, FileText, Fingerprint, GraduationCap, Heart, HeartPulse,
  House, Key, Landmark, Mail, PiggyBank, Receipt, Scroll, Shield, Syringe, Umbrella, Vote, Wallet, Wheat, Wind, Zap,
} from "lucide-react";

// Icon names sent by GET /api/profile/options
export const documentIcons = {
  fingerprint: Fingerprint, "credit-card": CreditCard, book: BookOpen, car: Car, vote: Vote, baby: Baby, wheat: Wheat, heart: Heart,
  "car-front": CarFront, shield: Shield, wind: Wind, "heart-pulse": HeartPulse, umbrella: Umbrella, syringe: Syringe,
  "graduation-cap": GraduationCap, "file-text": FileText, home: House, key: Key, zap: Zap, landmark: Landmark, wallet: Wallet,
  receipt: Receipt, mail: Mail, "file-check": FileCheck, "piggy-bank": PiggyBank, "badge-indian-rupee": BadgeIndianRupee, scroll: Scroll, camera: Camera,
};

export const lifeStageText = {
  student: "student",
  working: "working professional",
  self_employed: "self-employed",
  homemaker: "homemaker",
  retired: "retired",
};
