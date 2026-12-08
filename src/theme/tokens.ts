export const palette = {
  primary: '#9954C6', primaryDark: '#69349B', primaryLight: '#EBDDF8',
  background: '#FFFFFF', soft: '#FAF7FC', text: '#30163F',
  secondary: '#82768C', border: '#E8E3EC', gold: '#FFBF32', goldDark: '#D99A17',
  gems: '#39BDEB', gemsDark: '#1995C4', success: '#83C95B', successDark: '#58A93B',
  pink: '#F17AA6', cream: '#FFF0D6', streak: '#FF8C32', error: '#E86B75',
};

export const light = {
  canvas: palette.soft, surface: palette.background, text: palette.text,
  muted: '#6A5977', border: palette.border, accent: palette.primaryDark,
  lavender: '#F0E3FB', green: '#EDF7DC', cream: palette.cream,
  pink: '#FCE6F2', blue: '#E1F4FC', track: '#DDD0E8',
};

export const dark: typeof light = {
  canvas: '#1D1326', surface: '#291B36', text: '#FCF4FF',
  muted: '#D0BEDB', border: '#503861', accent: '#E1B4FF',
  lavender: '#43265A', green: '#283C2B', cream: '#46351F',
  pink: '#49283E', blue: '#233947', track: '#533E64',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { small: 12, card: 22, large: 28, pill: 100 };
export const font = { regular: 'Nunito_400Regular', bold: 'Nunito_700Bold', heavy: 'Nunito_900Black' };
export const motion = { press: 130 };
export const shadow = { shadowColor: '#30163F', shadowOpacity: 0.11, shadowRadius: 9,
  shadowOffset: { width: 0, height: 3 }, elevation: 2 };
