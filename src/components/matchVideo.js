import React from "react";
import { Box, Typography } from "@mui/material";
import { Track } from "livekit-client";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useTracks,
} from "@livekit/components-react";

// Max size of each square tile on desktop (px).
const TILE_MAX = 400;

const Tile = ({ trackRef, label, mirror = false, emptyText, sx }) => {
  const hasVideo = Boolean(trackRef?.publication);

  return (
    <Box
      sx={{
        overflow: "hidden",
        bgcolor: "#2c2c55",
        border: "1px solid rgba(79, 188, 144, 0.5)",
        boxSizing: "border-box",
        ...sx,
      }}
    >
      {hasVideo ? (
        <VideoTrack
          trackRef={trackRef}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: mirror ? "scaleX(-1)" : "none",
          }}
        />
      ) : (
        <Box
          sx={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            px: 1,
          }}
        >
          <Typography variant="caption" sx={{ color: "#aaa" }}>
            {emptyText}
          </Typography>
        </Box>
      )}

      <Typography
        variant="caption"
        sx={{
          position: "absolute",
          left: 6,
          bottom: 4,
          px: 1,
          borderRadius: 1,
          bgcolor: "rgba(14, 14, 44, 0.65)",
          color: "#fff",
        }}
      >
        {label}
      </Typography>
    </Box>
  );
};

// Desktop: two squares side by side
const desktopTile = {
  position: { lg: "relative" },
  flex: { lg: "1 1 0" },
  maxWidth: { lg: TILE_MAX },
  aspectRatio: { lg: "1 / 1" },
};

const VideoGrid = () => {
  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: true },
  ]);

  const stranger = tracks.find((t) => !t.participant.isLocal);
  const me = tracks.find((t) => t.participant.isLocal);

  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        height: { xs: "100%", lg: "auto" },
        display: { xs: "block", lg: "flex" },
        justifyContent: "center",
        gap: 2,
      }}
    >
      {/* Mobile: stranger fills the whole area */}
      <Tile
        trackRef={stranger}
        label="Stranger"
        emptyText="Waiting for the stranger's camera..."
        sx={{
          ...desktopTile,
          position: "relative",
          width: "100%",
          height: { xs: "100%", lg: "auto" },
          borderRadius: { xs: 0, lg: 2 },
        }}
      />

      {/* Mobile: you float in the top right corner */}
      <Tile
        trackRef={me}
        label="You"
        mirror
        emptyText="Camera off"
        sx={{
          ...desktopTile,
          position: { xs: "absolute", lg: "relative" },
          top: { xs: 8, lg: "auto" },
          right: { xs: 8, lg: "auto" },
          width: { xs: "30%", lg: "100%" },
          height: { xs: "34%", lg: "auto" },
          borderRadius: 2,
          zIndex: 1,
        }}
      />
    </Box>
  );
};

const MatchVideo = ({ serverUrl, token }) => {
  return (
    <Box
      sx={{
        width: "100%",
        height: { xs: "100%", lg: "auto" },
        mb: { xs: 0, lg: 2 },
        flexShrink: 0,
      }}
    >
      <LiveKitRoom
        serverUrl={serverUrl}
        token={token}
        connect
        video
        audio
        screen={false}
        style={{ height: "100%" }}
      >
        <VideoGrid />
        <RoomAudioRenderer />
      </LiveKitRoom>
    </Box>
  );
};

export default MatchVideo;
