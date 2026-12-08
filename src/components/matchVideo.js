import React from "react";
import { Box, Typography } from "@mui/material";
import { Track } from "livekit-client";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useTracks,
} from "@livekit/components-react";

// Max size of each square tile (px). Make it smaller/bigger if you want.
const TILE_MAX = 400;

const Tile = ({ trackRef, label, mirror = false, emptyText }) => {
  const hasVideo = Boolean(trackRef?.publication);

  return (
    <Box
      sx={{
        position: "relative",
        flex: "1 1 0",
        maxWidth: TILE_MAX,
        aspectRatio: "1 / 1",
        borderRadius: 2,
        overflow: "hidden",
        bgcolor: "#2c2c55",
        border: "1px solid rgba(79, 188, 144, 0.5)",
      }}
    >
      {hasVideo ? (
        <VideoTrack
          trackRef={trackRef}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: mirror ? "scaleX(-1)" : "none",
          }}
        />
      ) : (
        <Box
          sx={{
            width: "100%",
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
          left: 8,
          bottom: 6,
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

const VideoGrid = () => {
  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: true },
  ]);

  const stranger = tracks.find((t) => !t.participant.isLocal);
  const me = tracks.find((t) => t.participant.isLocal);

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        gap: 40,
        width: "100%",
      }}
    >
      <Tile
        trackRef={stranger}
        label="Stranger"
        emptyText="Waiting for the stranger's camera..."
      />

      <Tile trackRef={me} label="You" mirror emptyText="Your camera is off" />
    </Box>
  );
};

const MatchVideo = ({ serverUrl, token }) => {
  return (
    <Box sx={{ mb: 2, flexShrink: 0 }}>
      <LiveKitRoom
        serverUrl={serverUrl}
        token={token}
        connect
        video
        audio
        screen={false}
      >
        <VideoGrid />
        <RoomAudioRenderer />
      </LiveKitRoom>
    </Box>
  );
};

export default MatchVideo;
