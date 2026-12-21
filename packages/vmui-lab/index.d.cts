import type * as React from "react";
import type { SxProps, TypographyOwnProps } from "vmui-material";
import type {
  OverridableComponent,
  OverrideProps,
} from "vmui-material/OverridableComponent";

type Responsive =
  | number
  | string
  | readonly (number | string | null)[]
  | Readonly<Record<string, number | string | null | undefined>>;
type Position = "left" | "right" | "alternate" | "alternate-reverse";
interface LabProps<Classes> {
  children?: React.ReactNode;
  classes?: Partial<Classes>;
  sx?: SxProps;
}
export interface MasonryOwnProps extends LabProps<MasonryClasses> {
  children: React.ReactNode;
  columns?: Responsive;
  spacing?: Responsive;
  defaultColumns?: number;
  defaultHeight?: number;
  defaultSpacing?: number;
  sequential?: boolean;
}

export type MasonryClassKey = "root";
export type MasonryClasses = Record<MasonryClassKey, string>;
export const masonryClasses: Readonly<MasonryClasses>;
export function getMasonryUtilityClass(slot: string): string;
export interface MasonryTypeMap<P = {}, C extends React.ElementType = "div"> {
  props: P & MasonryOwnProps;
  defaultComponent: C;
}
export type MasonryProps<
  C extends React.ElementType = "div",
  P = {},
> = OverrideProps<MasonryTypeMap<P, C>, C> & { component?: C };
export const Masonry: OverridableComponent<MasonryTypeMap>;

export type TimelineClassKey =
  | "root"
  | "positionLeft"
  | "positionRight"
  | "positionAlternate"
  | "positionAlternateReverse";
export type TimelineClasses = Record<TimelineClassKey, string>;
export const timelineClasses: Readonly<TimelineClasses>;
export function getTimelineUtilityClass(slot: string): string;
export interface TimelineTypeMap<P = {}, C extends React.ElementType = "ul"> {
  props: P & LabProps<TimelineClasses> & { position?: Position };
  defaultComponent: C;
}
export type TimelineProps<
  C extends React.ElementType = "ul",
  P = {},
> = OverrideProps<TimelineTypeMap<P, C>, C> & { component?: C };
export const Timeline: OverridableComponent<TimelineTypeMap>;

export type TimelineItemClassKey =
  | "root"
  | "positionLeft"
  | "positionRight"
  | "positionAlternate"
  | "positionAlternateReverse"
  | "missingOppositeContent";
export type TimelineItemClasses = Record<TimelineItemClassKey, string>;
export const timelineItemClasses: Readonly<TimelineItemClasses>;
export function getTimelineItemUtilityClass(slot: string): string;
export interface TimelineItemTypeMap<
  P = {},
  C extends React.ElementType = "li",
> {
  props: P & LabProps<TimelineItemClasses> & { position?: Position };
  defaultComponent: C;
}
export type TimelineItemProps<
  C extends React.ElementType = "li",
  P = {},
> = OverrideProps<TimelineItemTypeMap<P, C>, C> & { component?: C };
export const TimelineItem: OverridableComponent<TimelineItemTypeMap>;

export type TimelineDotClassKey =
  | "root"
  | "filled"
  | "outlined"
  | "filledPrimary"
  | "outlinedPrimary"
  | "filledGrey"
  | "outlinedGrey"
  | "filledSecondary"
  | "outlinedSecondary";
export type TimelineDotClasses = Record<TimelineDotClassKey, string>;
export const timelineDotClasses: Readonly<TimelineDotClasses>;
export function getTimelineDotUtilityClass(slot: string): string;
export interface TimelineDotTypeMap<
  P = {},
  C extends React.ElementType = "span",
> {
  props: P &
    LabProps<TimelineDotClasses> & {
      color?:
        | "primary"
        | "secondary"
        | "grey"
        | "info"
        | "warning"
        | "error"
        | "success";
      variant?: "filled" | "outlined";
    };
  defaultComponent: C;
}
export type TimelineDotProps<
  C extends React.ElementType = "span",
  P = {},
> = OverrideProps<TimelineDotTypeMap<P, C>, C> & { component?: C };
export const TimelineDot: OverridableComponent<TimelineDotTypeMap>;

export type TimelineSeparatorClassKey = "root";
export type TimelineSeparatorClasses = Record<
  TimelineSeparatorClassKey,
  string
>;
export const timelineSeparatorClasses: Readonly<TimelineSeparatorClasses>;
export function getTimelineSeparatorUtilityClass(slot: string): string;
export interface TimelineSeparatorTypeMap<
  P = {},
  C extends React.ElementType = "div",
> {
  props: P & LabProps<TimelineSeparatorClasses>;
  defaultComponent: C;
}
export type TimelineSeparatorProps<
  C extends React.ElementType = "div",
  P = {},
> = OverrideProps<TimelineSeparatorTypeMap<P, C>, C> & { component?: C };
export const TimelineSeparator: OverridableComponent<TimelineSeparatorTypeMap>;

export type TimelineConnectorClassKey = "root";
export type TimelineConnectorClasses = Record<
  TimelineConnectorClassKey,
  string
>;
export const timelineConnectorClasses: Readonly<TimelineConnectorClasses>;
export function getTimelineConnectorUtilityClass(slot: string): string;
export interface TimelineConnectorTypeMap<
  P = {},
  C extends React.ElementType = "span",
> {
  props: P & LabProps<TimelineConnectorClasses>;
  defaultComponent: C;
}
export type TimelineConnectorProps<
  C extends React.ElementType = "span",
  P = {},
> = OverrideProps<TimelineConnectorTypeMap<P, C>, C> & { component?: C };
export const TimelineConnector: OverridableComponent<TimelineConnectorTypeMap>;

export type TimelineContentClassKey =
  | "root"
  | "positionLeft"
  | "positionRight"
  | "positionAlternate"
  | "positionAlternateReverse";
export type TimelineContentClasses = Record<TimelineContentClassKey, string>;
export const timelineContentClasses: Readonly<TimelineContentClasses>;
export function getTimelineContentUtilityClass(slot: string): string;
export interface TimelineContentTypeMap<
  P = {},
  C extends React.ElementType = "div",
> {
  props: P &
    LabProps<TimelineContentClasses> & { position?: Position } & Omit<
      TypographyOwnProps,
      "classes"
    >;
  defaultComponent: C;
}
export type TimelineContentProps<
  C extends React.ElementType = "div",
  P = {},
> = OverrideProps<TimelineContentTypeMap<P, C>, C> & { component?: C };
export const TimelineContent: OverridableComponent<TimelineContentTypeMap>;

export type TimelineOppositeContentClassKey =
  | "root"
  | "positionLeft"
  | "positionRight"
  | "positionAlternate"
  | "positionAlternateReverse";
export type TimelineOppositeContentClasses = Record<
  TimelineOppositeContentClassKey,
  string
>;
export const timelineOppositeContentClasses: Readonly<TimelineOppositeContentClasses>;
export function getTimelineOppositeContentUtilityClass(slot: string): string;
export interface TimelineOppositeContentTypeMap<
  P = {},
  C extends React.ElementType = "div",
> {
  props: P &
    LabProps<TimelineOppositeContentClasses> & { position?: Position } & Omit<
      TypographyOwnProps,
      "classes"
    >;
  defaultComponent: C;
}
export type TimelineOppositeContentProps<
  C extends React.ElementType = "div",
  P = {},
> = OverrideProps<TimelineOppositeContentTypeMap<P, C>, C> & { component?: C };
export const TimelineOppositeContent: OverridableComponent<TimelineOppositeContentTypeMap>;
