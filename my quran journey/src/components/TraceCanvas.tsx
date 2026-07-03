import { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { ReadableText as Text } from '@/components/ReadableText';
import { colors, radii, spacing } from '@/theme/theme';
import { evaluateTrace } from '@/utils/traceValidation';

interface Point {
  x: number;
  y: number;
}

interface TraceCanvasProps {
  guideLetter: string;
  prompt: string;
  onTraceComplete: () => void;
}

export const TraceCanvas = ({ guideLetter, prompt, onTraceComplete }: TraceCanvasProps) => {
  const [points, setPoints] = useState<Point[]>([]);
  const [bounds, setBounds] = useState({ width: 180, height: 180 });
  const [traceFeedback, setTraceFeedback] = useState('Trace the full letter shape.');
  const didComplete = useRef(false);

  const recordPoint = (point: Point) => {
    setPoints((current) => {
      const next = [...current, point];
      const evaluation = evaluateTrace(next, bounds);

      if (evaluation.complete) {
        setTraceFeedback('Beautiful tracing.');
        if (!didComplete.current) {
          didComplete.current = true;
          onTraceComplete();
        }
      } else if (evaluation.feedbackKey === 'traceTryLonger') {
        setTraceFeedback('Keep following the letter shape.');
      } else {
        setTraceFeedback('Start tracing the letter.');
      }

      return next;
    });
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
          recordPoint(point);
        },
        onPanResponderMove: (event) => {
          const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
          recordPoint(point);
        },
      }),
    [bounds, onTraceComplete],
  );

  return (
    <View>
      <Text style={styles.prompt}>{prompt}</Text>
      <View
        style={styles.canvas}
        onLayout={(event) => {
          setBounds({
            width: event.nativeEvent.layout.width,
            height: event.nativeEvent.layout.height,
          });
        }}
        {...responder.panHandlers}
      >
        <View style={styles.paperLine} />
        <View style={[styles.paperLine, styles.paperLineLower]} />
        <Text style={styles.guide}>{guideLetter}</Text>
        {points.map((point, index) => (
          <View
            key={`${point.x}-${point.y}-${index}`}
            style={[styles.dot, { left: point.x - 5, top: point.y - 5 }]}
          />
        ))}
      </View>
      <Text style={styles.feedback}>{traceFeedback}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  prompt: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  canvas: {
    minHeight: 178,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paperLine: {
    position: 'absolute',
    left: 18,
    right: 18,
    top: 66,
    borderTopWidth: 1,
    borderTopColor: '#E6D7B8',
  },
  paperLineLower: {
    top: 118,
  },
  guide: {
    position: 'absolute',
    color: '#D4C59F',
    fontSize: 128,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  dot: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  feedback: {
    color: colors.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});
