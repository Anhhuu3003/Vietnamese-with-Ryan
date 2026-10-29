'use client';

import React from 'react';
import { createComponent } from '@lit/react';

// Import Material Web Components
import { MdFilledButton as MdFilledButtonEl } from '@material/web/button/filled-button.js';
import { MdOutlinedButton as MdOutlinedButtonEl } from '@material/web/button/outlined-button.js';
import { MdTextButton as MdTextButtonEl } from '@material/web/button/text-button.js';
import { MdElevatedButton as MdElevatedButtonEl } from '@material/web/button/elevated-button.js';
import { MdFilledTonalButton as MdFilledTonalButtonEl } from '@material/web/button/filled-tonal-button.js';
import { MdIconButton as MdIconButtonEl } from '@material/web/iconbutton/icon-button.js';

import { MdOutlinedTextField as MdOutlinedTextFieldEl } from '@material/web/textfield/outlined-text-field.js';
import { MdFilledTextField as MdFilledTextFieldEl } from '@material/web/textfield/filled-text-field.js';

import { MdSwitch as MdSwitchEl } from '@material/web/switch/switch.js';
import { MdCheckbox as MdCheckboxEl } from '@material/web/checkbox/checkbox.js';
import { MdRadio as MdRadioEl } from '@material/web/radio/radio.js';

import { MdCircularProgress as MdCircularProgressEl } from '@material/web/progress/circular-progress.js';
import { MdLinearProgress as MdLinearProgressEl } from '@material/web/progress/linear-progress.js';
import { MdDivider as MdDividerEl } from '@material/web/divider/divider.js';

import { MdTabs as MdTabsEl } from '@material/web/tabs/tabs.js';
import { MdPrimaryTab as MdPrimaryTabEl } from '@material/web/tabs/primary-tab.js';
import { MdSecondaryTab as MdSecondaryTabEl } from '@material/web/tabs/secondary-tab.js';
import MdDialog from './md3/MdDialog';

import { MdList as MdListEl } from '@material/web/list/list.js';
import { MdListItem as MdListItemEl } from '@material/web/list/list-item.js';

import { MdMenu as MdMenuEl } from '@material/web/menu/menu.js';
import { MdMenuItem as MdMenuItemEl } from '@material/web/menu/menu-item.js';

import { MdFilledSelect as MdFilledSelectEl } from '@material/web/select/filled-select.js';
import { MdOutlinedSelect as MdOutlinedSelectEl } from '@material/web/select/outlined-select.js';
import { MdSelectOption as MdSelectOptionEl } from '@material/web/select/select-option.js';

import { MdAssistChip as MdAssistChipEl } from '@material/web/chips/assist-chip.js';
import { MdFilterChip as MdFilterChipEl } from '@material/web/chips/filter-chip.js';
import { MdInputChip as MdInputChipEl } from '@material/web/chips/input-chip.js';
import { MdSuggestionChip as MdSuggestionChipEl } from '@material/web/chips/suggestion-chip.js';
import { MdChipSet as MdChipSetEl } from '@material/web/chips/chip-set.js';

// Wrapped React Components with native DOM event listeners
export const MdFilledButton = createComponent({
  tagName: 'md-filled-button',
  elementClass: MdFilledButtonEl,
  react: React,
});

export const MdOutlinedButton = createComponent({
  tagName: 'md-outlined-button',
  elementClass: MdOutlinedButtonEl,
  react: React,
});

export const MdTextButton = createComponent({
  tagName: 'md-text-button',
  elementClass: MdTextButtonEl,
  react: React,
});

export const MdElevatedButton = createComponent({
  tagName: 'md-elevated-button',
  elementClass: MdElevatedButtonEl,
  react: React,
});

export const MdFilledTonalButton = createComponent({
  tagName: 'md-filled-tonal-button',
  elementClass: MdFilledTonalButtonEl,
  react: React,
});

export const MdIconButton = createComponent({
  tagName: 'md-icon-button',
  elementClass: MdIconButtonEl,
  react: React,
});

export const MdOutlinedTextField = createComponent({
  tagName: 'md-outlined-text-field',
  elementClass: MdOutlinedTextFieldEl,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change',
  },
});

export const MdFilledTextField = createComponent({
  tagName: 'md-filled-text-field',
  elementClass: MdFilledTextFieldEl,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change',
  },
});

export const MdSwitch = createComponent({
  tagName: 'md-switch',
  elementClass: MdSwitchEl,
  react: React,
  events: {
    onChange: 'change',
    onInput: 'input',
  },
});

export const MdCheckbox = createComponent({
  tagName: 'md-checkbox',
  elementClass: MdCheckboxEl,
  react: React,
  events: {
    onChange: 'change',
    onInput: 'input',
  },
});

export const MdRadio = createComponent({
  tagName: 'md-radio',
  elementClass: MdRadioEl,
  react: React,
  events: {
    onChange: 'change',
    onInput: 'input',
  },
});

export const MdCircularProgress = createComponent({
  tagName: 'md-circular-progress',
  elementClass: MdCircularProgressEl,
  react: React,
});

export const MdLinearProgress = createComponent({
  tagName: 'md-linear-progress',
  elementClass: MdLinearProgressEl,
  react: React,
});

export const MdDivider = createComponent({
  tagName: 'md-divider',
  elementClass: MdDividerEl,
  react: React,
});

export const MdTabs = createComponent({
  tagName: 'md-tabs',
  elementClass: MdTabsEl,
  react: React,
  events: {
    onChange: 'change',
  },
});

export const MdPrimaryTab = createComponent({
  tagName: 'md-primary-tab',
  elementClass: MdPrimaryTabEl,
  react: React,
});

export const MdSecondaryTab = createComponent({
  tagName: 'md-secondary-tab',
  elementClass: MdSecondaryTabEl,
  react: React,
});

export { default as MdDialog } from './md3/MdDialog';

export const MdList = createComponent({
  tagName: 'md-list',
  elementClass: MdListEl,
  react: React,
});

export const MdListItem = createComponent({
  tagName: 'md-list-item',
  elementClass: MdListItemEl,
  react: React,
});

export const MdMenu = createComponent({
  tagName: 'md-menu',
  elementClass: MdMenuEl,
  react: React,
  events: {
    onClosed: 'closed',
    onOpened: 'opened',
  },
});

export const MdMenuItem = createComponent({
  tagName: 'md-menu-item',
  elementClass: MdMenuItemEl,
  react: React,
});

export const MdFilledSelect = createComponent({
  tagName: 'md-filled-select',
  elementClass: MdFilledSelectEl,
  react: React,
  events: {
    onChange: 'change',
    onInput: 'input',
  },
});

export const MdOutlinedSelect = createComponent({
  tagName: 'md-outlined-select',
  elementClass: MdOutlinedSelectEl,
  react: React,
  events: {
    onChange: 'change',
    onInput: 'input',
  },
});

export const MdSelectOption = createComponent({
  tagName: 'md-select-option',
  elementClass: MdSelectOptionEl,
  react: React,
});

export const MdAssistChip = createComponent({
  tagName: 'md-assist-chip',
  elementClass: MdAssistChipEl,
  react: React,
});

export const MdFilterChip = createComponent({
  tagName: 'md-filter-chip',
  elementClass: MdFilterChipEl,
  react: React,
  events: {
    onChange: 'change',
  },
});

export const MdInputChip = createComponent({
  tagName: 'md-input-chip',
  elementClass: MdInputChipEl,
  react: React,
  events: {
    onRemove: 'remove',
  },
});

export const MdSuggestionChip = createComponent({
  tagName: 'md-suggestion-chip',
  elementClass: MdSuggestionChipEl,
  react: React,
});

export const MdChipSet = createComponent({
  tagName: 'md-chip-set',
  elementClass: MdChipSetEl,
  react: React,
});


