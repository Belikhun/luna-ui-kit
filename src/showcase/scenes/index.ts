// Copyright (c) 2022-2026 Belikhun
// @license MIT (see LICENSE at the repository root)

import type { SceneDef } from '../framework/types';
import buttons from './buttons.scene';
import charts from './charts.scene';
import dialogs from './dialogs.scene';
import i18n from './i18n.scene';
import inputs from './inputs.scene';
import layout from './layout.scene';
import menus from './menus.scene';
import messages from './messages.scene';
import progress from './progress.scene';
import shell from './shell.scene';
import status from './status.scene';
import tables from './tables.scene';

/** Every scene, in the order the menu lists them. */
export const SCENES: SceneDef[] = [buttons, inputs, menus, dialogs, layout, tables, status, messages, progress, charts, shell, i18n];
