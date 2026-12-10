import { format } from 'd3-format';
import { utcFormat, utcParse } from 'd3-time-format';

const withThousands = format(',');

/** Formats a value expressed in USD thousands, e.g. 42 -> "$42K". */
export const formatUsdThousands = (value: number): string => `$${withThousands(value)}K`;
export const formatInteger = (value: number): string => withThousands(value);
/** Whole-number percentage of a 0–1 ratio, e.g. 0.31 -> "31%". */
export const formatPercent = format('.0%');

/** Parses `YYYY-MM-DD` as a UTC date so months never shift with the viewer's time zone. */
export const parseIsoDate = utcParse('%Y-%m-%d');
export const formatMonthShort = utcFormat('%b');
export const formatMonthYear = utcFormat('%B %Y');
