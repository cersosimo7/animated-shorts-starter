import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/demo/Bridge";

// Register one <Composition> per video. Claude adds new ones here (see CLAUDE.md).
export const Root: React.FC = () => (
  <>
    <Composition id="Demo" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
