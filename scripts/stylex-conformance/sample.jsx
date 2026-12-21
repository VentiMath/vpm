import React from "react";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";

export function panel(index = 0, onClick) {
  const row = (index & 1) === 0;
  const disabled = (index & 2) !== 0;
  return (
    <Stack
      direction={row ? "horizontal" : "vertical"}
      gap={row ? 2 : 4}
      wrap={row ? "wrap" : undefined}
      hAlign="center"
      vAlign="center"
      data-stack=""
      xstyle={[
        [{ $$css: true, custom: "panel-class" }, { "--scaleX": index + 1 }],
      ]}
    >
      <Text
        weight={row ? "bold" : "medium"}
        hasTabularNumbers={Boolean(index & 4)}
        maxLines={index & 8 ? 1 : 0}
        hasTruncateTooltip={false}
      >
        Round {index + 1}
      </Text>
      <Button
        variant={row ? "primary" : "secondary"}
        isDisabled={disabled}
        onClick={onClick}
        label="Open"
      >
        Open
      </Button>
    </Stack>
  );
}
