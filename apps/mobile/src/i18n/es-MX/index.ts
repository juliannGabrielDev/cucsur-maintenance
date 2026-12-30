import { auth } from './auth';
import { common } from './common';
import { domain } from './domain';
import { entities } from './entities';
import { homes } from './homes';
import { nav } from './nav';
import { notifications } from './notifications';
import { profile } from './profile';
import { reports } from './reports';
import { settings } from './settings';
import { ui } from './ui';

export const esMX = {
	...common,
	...nav,
	...domain,
	...settings,
	...profile,
	...notifications,
	...auth,
	...ui,
	...reports,
	...homes,
	...entities,
} as const;

export type TranslationKey = keyof typeof esMX;
