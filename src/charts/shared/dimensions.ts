export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Margin {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface Dimensions extends Size {
  readonly innerWidth: number;
  readonly innerHeight: number;
  readonly margin: Margin;
}

/** D3 margin convention: derives the plot area from the outer size and the margins. */
export function getDimensions({ width, height }: Size, margin: Margin): Dimensions {
  return {
    width,
    height,
    margin,
    innerWidth: Math.max(0, width - margin.left - margin.right),
    innerHeight: Math.max(0, height - margin.top - margin.bottom),
  };
}

/** True once a container has been measured with a drawable area. */
export function hasArea({ width, height }: Size): boolean {
  return width > 0 && height > 0;
}
