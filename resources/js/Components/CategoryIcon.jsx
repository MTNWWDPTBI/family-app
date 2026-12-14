import {
    Baby,
    Briefcase,
    Car,
    Coffee,
    CreditCard,
    Gift,
    GraduationCap,
    HandHeart,
    HeartPulse,
    Home,
    Plane,
    PlusCircle,
    Receipt,
    ShoppingBag,
    ShoppingBasket,
    Store,
    Tag,
    TrendingUp,
    Utensils,
    Wifi,
    Zap,
} from 'lucide-react';

export const CATEGORY_ICON_MAP = {
    'shopping-basket': ShoppingBasket,
    utensils: Utensils,
    zap: Zap,
    wifi: Wifi,
    car: Car,
    'heart-pulse': HeartPulse,
    'graduation-cap': GraduationCap,
    'credit-card': CreditCard,
    home: Home,
    'hand-heart': HandHeart,
    receipt: Receipt,
    briefcase: Briefcase,
    gift: Gift,
    store: Store,
    'trending-up': TrendingUp,
    'plus-circle': PlusCircle,
    'shopping-bag': ShoppingBag,
    coffee: Coffee,
    baby: Baby,
    plane: Plane,
    tag: Tag,
};

export const CATEGORY_ICON_OPTIONS = Object.keys(CATEGORY_ICON_MAP);

export default function CategoryIcon({ name, className = 'h-4 w-4', style }) {
    const IconComponent = CATEGORY_ICON_MAP[name] || Tag;
    return <IconComponent className={className} style={style} aria-hidden="true" />;
}
