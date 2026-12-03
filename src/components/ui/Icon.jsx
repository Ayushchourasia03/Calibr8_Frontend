import {
  AccessibilityIcon, AlertTriangle, ArrowLeft, ArrowRight, ArrowUpDown, Award, BookOpen, Bookmark, Box, Bug, Building2,
  CalendarCheck, Check, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, Clock, Code2, Coins, Copy, Cpu,
  CreditCard, Database, Download, Eye, EyeOff, Flag, Flame, Gem, Gift, GitBranch, Globe, Grid3x3, Hash, History, Info,
  Keyboard, Layers, Lightbulb, List, Lock, LogOut, Mail, Maximize, Moon, Network, NotebookPen, Pause, Pencil, Play,
  Puzzle, RefreshCw, Route, Search, Send, Settings, Share2, Shield, ShieldCheck, ShoppingBag, SkipBack, SkipForward,
  Snowflake, Sparkles, Star, Sun, Table2, Target, Terminal, Trash2, Trophy, Type, Unlock, User, Users, Video, X, Zap,
  BarChart3, Smartphone,
} from 'lucide-react';

/**
 * Lookup for icons referenced by name in data (topics, badges, sections).
 * Components that know their icon import it from lucide-react directly.
 */
export const ICONS = {
  AccessibilityIcon, AlertTriangle, ArrowLeft, ArrowRight, ArrowUpDown, Award, BarChart3, BookOpen, Bookmark, Box, Bug,
  Building2, CalendarCheck, Check, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, Clock, Code2, Coins, Copy,
  Cpu, CreditCard, Database, Download, Eye, EyeOff, Flag, Flame, Gem, Gift, GitBranch, Globe, Grid3x3, Hash, History,
  Info, Keyboard, Layers, Lightbulb, List, Lock, LogOut, Mail, Maximize, Moon, Network, NotebookPen, Pause, Pencil,
  Play, Puzzle, RefreshCw, Route, Search, Send, Settings, Share2, Shield, ShieldCheck, ShoppingBag, SkipBack,
  SkipForward, Smartphone, Snowflake, Sparkles, Star, Sun, Table2, Target, Terminal, Trash2, Trophy, Type, Unlock,
  User, Users, Video, X, Zap,
};

export function Icon({ name, size = 18, className, ...rest }) {
  const C = ICONS[name] ?? Info;
  return <C size={size} aria-hidden="true" className={className} {...rest} />;
}
