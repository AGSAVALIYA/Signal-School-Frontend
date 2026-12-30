import { useMediaQuery } from '@mui/material';

// A computer or a tablet held sideways: the menu stands at the side, and lists are tables.
export default () => useMediaQuery((th) => th.breakpoints.up('md'), { noSsr: true });
