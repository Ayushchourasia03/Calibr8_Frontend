import { BarChart3, BookOpen, Building2, CalendarCheck, GraduationCap, List as ListIcon, ShoppingBag } from 'lucide-react';

/** The main sections, shared by the side rail and the menu on the question pages. */
export const SECTIONS = [
  ['/today', 'Today', CalendarCheck],
  ['/problems', 'Problems', ListIcon],
  ['/library', 'Learn', BookOpen],
  ['/prep', 'Prepare', GraduationCap],
  ['/tracks', 'Companies', Building2],
  ['/rankings', 'Rankings', BarChart3],
  ['/store', 'Store', ShoppingBag],
];
