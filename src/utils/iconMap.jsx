/* eslint-disable react-refresh/only-export-components */
import React from "react";
import {
  Code2,
  Gamepad2,
  Terminal,
  FileJson,
  Atom,
  Server,
  Palette,
  BrainCircuit,
  Sparkles,
  MapPin,
  Briefcase,
  UserCheck,
  Users,
  Lightbulb,
  RefreshCw,
  Award,
  Trophy,
  Bot,
  Zap,
  Layers,
  Cpu,
  FileSpreadsheet,
  Rocket,
  Star,
  Globe,
  Database,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";

export const ICON_COMPONENTS = {
  Code2,
  Gamepad2,
  Terminal,
  FileJson,
  Atom,
  Server,
  Palette,
  BrainCircuit,
  Sparkles,
  MapPin,
  Briefcase,
  UserCheck,
  Users,
  Lightbulb,
  RefreshCw,
  Award,
  Trophy,
  Bot,
  Zap,
  Layers,
  Cpu,
  FileSpreadsheet,
  Rocket,
  Star,
  Globe,
  Database,
  ShieldCheck,
  GraduationCap,
};

export const ICON_OPTIONS = Object.keys(ICON_COMPONENTS);

export function renderIcon(iconName, size = 18) {
  const IconComp = ICON_COMPONENTS[iconName] || Sparkles;
  return <IconComp size={size} />;
}
