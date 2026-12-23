import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/demo/Bridge";
import { BridgeShort as OfficeShort, BRIDGE_FRAMES as OFFICE_FRAMES } from "./videos/office/Bridge";

// Register one <Composition> per video. Claude adds new ones here (see CLAUDE.md).
export const Root: React.FC = () => (
  <>
    <Composition id="Demo" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Office" component={OfficeShort} durationInFrames={OFFICE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
