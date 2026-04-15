import { COLORS } from '@/constants/Colors';
import { useColorScheme } from 'nativewind';

export const useThemedColors = () => {
    const { colorScheme } = useColorScheme();
    const theme = colorScheme === 'dark' ? 'dark' : 'light';
    const colors = COLORS[theme];

    return { colors, theme };
};
