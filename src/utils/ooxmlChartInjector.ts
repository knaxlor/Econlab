import JSZip from 'jszip';

export type NativeExcelChartKind = 'scatter' | 'line' | 'bar' | 'area' | 'combo';

export interface NativeChartSeriesSpec {
  name: string;
  /** Optional cell ref for dynamic series header e.g. 'Sheet1'!$B$34 */
  nameFormula?: string;
  /** Cell range for X values (scatter) or Category labels (line/bar/area/combo) */
  xFormula: string;
  /** Cell range for Y values */
  yFormula: string;
  /** Cached numeric X values (scatter) */
  xValues?: Array<number | null>;
  /** Cached string category labels (line/bar/area/combo) */
  xCategories?: string[];
  /** Cached numeric Y values */
  yValues: Array<number | null>;
  /** 6-digit hex color without # e.g. '1D4ED8' */
  colorHex: string;
  /** Line style: solid, dash, or none (marker-only point) */
  lineStyle?: 'solid' | 'dash' | 'none';
  /** Show circle markers on data points */
  marker?: boolean;
  /** Smooth curve interpolation */
  smooth?: boolean;
  /** Width in points (default 2.25) */
  widthPt?: number;
  /** Axis assignment for Dual-Axis Combo mode */
  axis?: 'left' | 'right';
  /** Series visualization type for Dual-Axis Combo mode */
  comboType?: 'bar' | 'line';
}

export interface NativeScatterChartConfig {
  /** Chart type to emit in xl/charts/chart1.xml (defaults to 'scatter') */
  chartKind?: NativeExcelChartKind;
  title: string;
  xAxisTitle: string;
  yAxisTitle: string;
  /** Secondary right Y-axis title for Dual-Axis Combo charts */
  yRightAxisTitle?: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  xNumFmt?: string;
  yNumFmt?: string;
  /** Anchor position (0-indexed col/row) */
  anchor: {
    fromCol: number;
    fromRow: number;
    toCol: number;
    toRow: number;
  };
  series: NativeChartSeriesSpec[];
}

function escapeXmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXmlAttr(str: string): string {
  return escapeXmlText(str).replace(/"/g, '&quot;');
}

function cleanHex(hex: string): string {
  const cleaned = hex.replace('#', '').trim().toUpperCase();
  return /^[0-9A-F]{6}$/.test(cleaned) ? cleaned : '1D4ED8';
}

function buildRichTitleXml(
  text: string,
  fontSizeHundredths = 1300,
  bold = true,
  color = '1E293B'
): string {
  return `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${fontSizeHundredths}" b="${bold ? '1' : '0'}"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Calibri"/></a:defRPr></a:pPr><a:r><a:rPr lang="en-US" sz="${fontSizeHundredths}" b="${bold ? '1' : '0'}"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${escapeXmlText(text)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`;
}

function buildNumCacheXml(values: Array<number | null>, formatCode = '0.00'): string {
  const pts: string[] = [];
  values.forEach((v, idx) => {
    if (v !== null && Number.isFinite(v)) {
      pts.push(`<c:pt idx="${idx}"><c:v>${Number(v.toFixed(6))}</c:v></c:pt>`);
    }
  });
  return `<c:numCache><c:formatCode>${escapeXmlText(formatCode)}</c:formatCode><c:ptCount val="${values.length}"/>${pts.join('')}</c:numCache>`;
}

function buildStrCacheXml(cats: string[]): string {
  const pts = cats
    .map((c, idx) => `<c:pt idx="${idx}"><c:v>${escapeXmlText(c)}</c:v></c:pt>`)
    .join('');
  return `<c:strCache><c:ptCount val="${cats.length}"/>${pts}</c:strCache>`;
}

function buildSeriesHeaderXml(ser: NativeChartSeriesSpec): string {
  return ser.nameFormula
    ? `<c:tx><c:strRef><c:f>${escapeXmlText(ser.nameFormula)}</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${escapeXmlText(ser.name)}</c:v></c:pt></c:strCache></c:strRef></c:tx>`
    : `<c:tx><c:v>${escapeXmlText(ser.name)}</c:v></c:tx>`;
}

function buildScatterSeriesXml(ser: NativeChartSeriesSpec, index: number): string {
  const hex = cleanHex(ser.colorHex);
  const widthEmu = Math.round((ser.widthPt ?? 2.25) * 12700);
  const txXml = buildSeriesHeaderXml(ser);

  const lineXml =
    ser.lineStyle === 'none'
      ? `<c:spPr><a:ln><a:noFill/></a:ln></c:spPr>`
      : `<c:spPr><a:ln w="${widthEmu}" cap="rnd"><a:solidFill><a:srgbClr val="${hex}"/></a:solidFill>${
          ser.lineStyle === 'dash' ? '<a:prstDash val="dash"/>' : '<a:prstDash val="solid"/>'
        }</a:ln></c:spPr>`;

  const markerXml = ser.marker
    ? `<c:marker><c:symbol val="circle"/><c:size val="8"/><c:spPr><a:solidFill><a:srgbClr val="${hex}"/></a:solidFill><a:ln w="15875"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:marker>`
    : `<c:marker><c:symbol val="none"/></c:marker>`;

  const xVals = ser.xValues ?? ser.yValues.map((_, i) => i + 1);

  return (
    `<c:ser>` +
    `<c:idx val="${index}"/>` +
    `<c:order val="${index}"/>` +
    txXml +
    lineXml +
    markerXml +
    `<c:xVal><c:numRef><c:f>${escapeXmlText(ser.xFormula)}</c:f>${buildNumCacheXml(xVals)}</c:numRef></c:xVal>` +
    `<c:yVal><c:numRef><c:f>${escapeXmlText(ser.yFormula)}</c:f>${buildNumCacheXml(ser.yValues)}</c:numRef></c:yVal>` +
    `<c:smooth val="${ser.smooth ? '1' : '0'}"/>` +
    `</c:ser>`
  );
}

function buildLineSeriesXml(ser: NativeChartSeriesSpec, index: number): string {
  const hex = cleanHex(ser.colorHex);
  const widthEmu = Math.round((ser.widthPt ?? 2.25) * 12700);
  const txXml = buildSeriesHeaderXml(ser);
  const cats = ser.xCategories ?? ser.yValues.map((_, i) => String(i + 1));

  return (
    `<c:ser>` +
    `<c:idx val="${index}"/>` +
    `<c:order val="${index}"/>` +
    txXml +
    `<c:spPr><a:ln w="${widthEmu}" cap="rnd"><a:solidFill><a:srgbClr val="${hex}"/></a:solidFill><a:prstDash val="solid"/></a:ln></c:spPr>` +
    `<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill><a:srgbClr val="${hex}"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:marker>` +
    `<c:cat><c:strRef><c:f>${escapeXmlText(ser.xFormula)}</c:f>${buildStrCacheXml(cats)}</c:strRef></c:cat>` +
    `<c:val><c:numRef><c:f>${escapeXmlText(ser.yFormula)}</c:f>${buildNumCacheXml(ser.yValues)}</c:numRef></c:val>` +
    `<c:smooth val="0"/>` +
    `</c:ser>`
  );
}

function buildBarSeriesXml(ser: NativeChartSeriesSpec, index: number): string {
  const hex = cleanHex(ser.colorHex);
  const txXml = buildSeriesHeaderXml(ser);
  const cats = ser.xCategories ?? ser.yValues.map((_, i) => String(i + 1));

  // Strict ECMA-376 barSer child order: idx -> order -> tx -> spPr -> invertIfNegative -> cat -> val
  return (
    `<c:ser>` +
    `<c:idx val="${index}"/>` +
    `<c:order val="${index}"/>` +
    txXml +
    `<c:spPr><a:solidFill><a:srgbClr val="${hex}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>` +
    `<c:invertIfNegative val="0"/>` +
    `<c:cat><c:strRef><c:f>${escapeXmlText(ser.xFormula)}</c:f>${buildStrCacheXml(cats)}</c:strRef></c:cat>` +
    `<c:val><c:numRef><c:f>${escapeXmlText(ser.yFormula)}</c:f>${buildNumCacheXml(ser.yValues)}</c:numRef></c:val>` +
    `</c:ser>`
  );
}

function buildAreaSeriesXml(ser: NativeChartSeriesSpec, index: number): string {
  const hex = cleanHex(ser.colorHex);
  const txXml = buildSeriesHeaderXml(ser);
  const cats = ser.xCategories ?? ser.yValues.map((_, i) => String(i + 1));

  // Strict ECMA-376 areaSer child order: idx -> order -> tx -> spPr -> cat -> val
  return (
    `<c:ser>` +
    `<c:idx val="${index}"/>` +
    `<c:order val="${index}"/>` +
    txXml +
    `<c:spPr><a:solidFill><a:srgbClr val="${hex}"><a:alpha val="45000"/></a:srgbClr></a:solidFill><a:ln w="22225"><a:solidFill><a:srgbClr val="${hex}"/></a:solidFill></a:ln></c:spPr>` +
    `<c:cat><c:strRef><c:f>${escapeXmlText(ser.xFormula)}</c:f>${buildStrCacheXml(cats)}</c:strRef></c:cat>` +
    `<c:val><c:numRef><c:f>${escapeXmlText(ser.yFormula)}</c:f>${buildNumCacheXml(ser.yValues)}</c:numRef></c:val>` +
    `</c:ser>`
  );
}

function buildValScalingXml(min?: number, max?: number): string {
  const maxTag = typeof max === 'number' && Number.isFinite(max) ? `<c:max val="${max}"/>` : '';
  const minTag = typeof min === 'number' && Number.isFinite(min) ? `<c:min val="${min}"/>` : '';
  return `<c:scaling><c:orientation val="minMax"/>${maxTag}${minTag}</c:scaling>`;
}

function buildChartXml(cfg: NativeScatterChartConfig): string {
  const kind: NativeExcelChartKind = cfg.chartKind ?? 'scatter';
  const xAxId = '11111111';
  const yAxId = '22222222';
  const x2AxId = '33333333';
  const y2AxId = '44444444';
  const xFmt = cfg.xNumFmt ?? '0';
  const yFmt = cfg.yNumFmt ?? '0.0';

  let plotChartXml = '';
  let axesXml = '';

  if (kind === 'combo') {
    const rawLeft = cfg.series.filter((s) => (s.axis ?? 'left') === 'left');
    const rawRight = cfg.series.filter((s) => s.axis === 'right');
    // If user put all series on right, promote them cleanly to primary left axis so no orphan axis exists
    const effectiveLeft = rawLeft.length > 0 ? rawLeft : cfg.series;
    const effectiveRight = rawLeft.length > 0 ? rawRight : [];
    const hasSecondary = effectiveRight.length > 0;

    let globalIdx = 0;
    const leftBars = effectiveLeft.filter((s) => (s.comboType ?? 'bar') === 'bar');
    const leftLines = effectiveLeft.filter((s) => (s.comboType ?? 'bar') === 'line');
    const rightBars = effectiveRight.filter((s) => (s.comboType ?? 'line') === 'bar');
    const rightLines = effectiveRight.filter((s) => (s.comboType ?? 'line') === 'line');

    const chartBlocks: string[] = [];

    if (leftBars.length > 0) {
      const sXml = leftBars.map((s) => buildBarSeriesXml(s, globalIdx++)).join('');
      chartBlocks.push(`
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:varyColors val="0"/>
        ${sXml}
        <c:gapWidth val="120"/>
        <c:overlap val="-15"/>
        <c:axId val="${xAxId}"/>
        <c:axId val="${yAxId}"/>
      </c:barChart>`);
    }

    if (leftLines.length > 0) {
      const sXml = leftLines.map((s) => buildLineSeriesXml(s, globalIdx++)).join('');
      chartBlocks.push(`
      <c:lineChart>
        <c:grouping val="standard"/>
        <c:varyColors val="0"/>
        ${sXml}
        <c:marker val="1"/>
        <c:smooth val="0"/>
        <c:axId val="${xAxId}"/>
        <c:axId val="${yAxId}"/>
      </c:lineChart>`);
    }

    if (rightBars.length > 0) {
      const sXml = rightBars.map((s) => buildBarSeriesXml(s, globalIdx++)).join('');
      chartBlocks.push(`
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:varyColors val="0"/>
        ${sXml}
        <c:gapWidth val="140"/>
        <c:overlap val="-15"/>
        <c:axId val="${x2AxId}"/>
        <c:axId val="${y2AxId}"/>
      </c:barChart>`);
    }

    if (rightLines.length > 0) {
      const sXml = rightLines.map((s) => buildLineSeriesXml(s, globalIdx++)).join('');
      chartBlocks.push(`
      <c:lineChart>
        <c:grouping val="standard"/>
        <c:varyColors val="0"/>
        ${sXml}
        <c:marker val="1"/>
        <c:smooth val="0"/>
        <c:axId val="${x2AxId}"/>
        <c:axId val="${y2AxId}"/>
      </c:lineChart>`);
    }

    plotChartXml = chartBlocks.join('\n');

    const leftColor = hasSecondary ? cleanHex(effectiveLeft[0].colorHex) : '334155';
    const rightColor = hasSecondary ? cleanHex(effectiveRight[0].colorHex) : '334155';

    // Primary X (catAx) + Primary Left Y1 (valAx)
    const primaryAxes = `
      <c:catAx>
        <c:axId val="${xAxId}"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="b"/>
        ${buildRichTitleXml(cfg.xAxisTitle, 1050, true, '334155')}
        <c:numFmt formatCode="General" sourceLinked="1"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="12700"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${yAxId}"/>
        <c:crosses val="autoZero"/>
        <c:auto val="1"/>
        <c:lblAlgn val="ctr"/>
        <c:lblOffset val="100"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="${yAxId}"/>
        ${buildValScalingXml(cfg.yMin, cfg.yMax)}
        <c:delete val="0"/>
        <c:axPos val="l"/>
        <c:majorGridlines>
          <c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln></c:spPr>
        </c:majorGridlines>
        ${buildRichTitleXml(cfg.yAxisTitle, 1050, true, leftColor)}
        <c:numFmt formatCode="${escapeXmlAttr(yFmt)}" sourceLinked="0"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="15875"><a:solidFill><a:srgbClr val="${leftColor}"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${xAxId}"/>
        <c:crosses val="autoZero"/>
        <c:crossBetween val="${leftBars.length > 0 ? 'between' : 'midCat'}"/>
      </c:valAx>`;

    // Secondary hidden companion X2 (catAx) + Visible Right Y2 (valAx with axPos="r" and crosses="max")
    const secondaryAxes = hasSecondary
      ? `
      <c:catAx>
        <c:axId val="${x2AxId}"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="1"/>
        <c:axPos val="t"/>
        <c:numFmt formatCode="General" sourceLinked="1"/>
        <c:majorTickMark val="none"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="none"/>
        <c:crossAx val="${y2AxId}"/>
        <c:crosses val="max"/>
        <c:auto val="1"/>
        <c:lblAlgn val="ctr"/>
        <c:lblOffset val="100"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="${y2AxId}"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="r"/>
        ${buildRichTitleXml(cfg.yRightAxisTitle || 'Y2', 1050, true, rightColor)}
        <c:numFmt formatCode="${escapeXmlAttr(yFmt)}" sourceLinked="0"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="15875"><a:solidFill><a:srgbClr val="${rightColor}"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${x2AxId}"/>
        <c:crosses val="max"/>
        <c:crossBetween val="${rightBars.length > 0 ? 'between' : 'midCat'}"/>
      </c:valAx>`
      : '';

    axesXml = `${primaryAxes}${secondaryAxes}`;
  } else if (kind === 'scatter') {
    const allMarkerOnly = cfg.series.every((s) => s.lineStyle === 'none');
    const scatterStyle = allMarkerOnly ? 'lineMarker' : 'line';
    const seriesXml = cfg.series.map((s, i) => buildScatterSeriesXml(s, i)).join('');
    plotChartXml = `
      <c:scatterChart>
        <c:scatterStyle val="${scatterStyle}"/>
        <c:varyColors val="0"/>
        ${seriesXml}
        <c:axId val="${xAxId}"/>
        <c:axId val="${yAxId}"/>
      </c:scatterChart>`;
    axesXml = `
      <c:valAx>
        <c:axId val="${xAxId}"/>
        ${buildValScalingXml(cfg.xMin ?? 0, cfg.xMax)}
        <c:delete val="0"/>
        <c:axPos val="b"/>
        <c:majorGridlines>
          <c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln></c:spPr>
        </c:majorGridlines>
        ${buildRichTitleXml(cfg.xAxisTitle, 1050, true, '334155')}
        <c:numFmt formatCode="${escapeXmlAttr(xFmt)}" sourceLinked="0"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="12700"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${yAxId}"/>
        <c:crosses val="autoZero"/>
        <c:crossBetween val="midCat"/>
      </c:valAx>
      <c:valAx>
        <c:axId val="${yAxId}"/>
        ${buildValScalingXml(cfg.yMin, cfg.yMax)}
        <c:delete val="0"/>
        <c:axPos val="l"/>
        <c:majorGridlines>
          <c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln></c:spPr>
        </c:majorGridlines>
        ${buildRichTitleXml(cfg.yAxisTitle, 1050, true, '334155')}
        <c:numFmt formatCode="${escapeXmlAttr(yFmt)}" sourceLinked="0"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="12700"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${xAxId}"/>
        <c:crosses val="autoZero"/>
        <c:crossBetween val="midCat"/>
      </c:valAx>`;
  } else {
    if (kind === 'bar') {
      const seriesXml = cfg.series.map((s, i) => buildBarSeriesXml(s, i)).join('');
      plotChartXml = `
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:varyColors val="0"/>
        ${seriesXml}
        <c:gapWidth val="120"/>
        <c:overlap val="-15"/>
        <c:axId val="${xAxId}"/>
        <c:axId val="${yAxId}"/>
      </c:barChart>`;
    } else if (kind === 'area') {
      const seriesXml = cfg.series.map((s, i) => buildAreaSeriesXml(s, i)).join('');
      plotChartXml = `
      <c:areaChart>
        <c:grouping val="standard"/>
        <c:varyColors val="0"/>
        ${seriesXml}
        <c:axId val="${xAxId}"/>
        <c:axId val="${yAxId}"/>
      </c:areaChart>`;
    } else {
      const seriesXml = cfg.series.map((s, i) => buildLineSeriesXml(s, i)).join('');
      plotChartXml = `
      <c:lineChart>
        <c:grouping val="standard"/>
        <c:varyColors val="0"/>
        ${seriesXml}
        <c:marker val="1"/>
        <c:smooth val="0"/>
        <c:axId val="${xAxId}"/>
        <c:axId val="${yAxId}"/>
      </c:lineChart>`;
    }

    axesXml = `
      <c:catAx>
        <c:axId val="${xAxId}"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="b"/>
        ${buildRichTitleXml(cfg.xAxisTitle, 1050, true, '334155')}
        <c:numFmt formatCode="General" sourceLinked="1"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="12700"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${yAxId}"/>
        <c:crosses val="autoZero"/>
        <c:auto val="1"/>
        <c:lblAlgn val="ctr"/>
        <c:lblOffset val="100"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="${yAxId}"/>
        ${buildValScalingXml(cfg.yMin, cfg.yMax)}
        <c:delete val="0"/>
        <c:axPos val="l"/>
        <c:majorGridlines>
          <c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln></c:spPr>
        </c:majorGridlines>
        ${buildRichTitleXml(cfg.yAxisTitle, 1050, true, '334155')}
        <c:numFmt formatCode="${escapeXmlAttr(yFmt)}" sourceLinked="0"/>
        <c:majorTickMark val="out"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:spPr><a:ln w="12700"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:ln></c:spPr>
        <c:crossAx val="${xAxId}"/>
        <c:crosses val="autoZero"/>
        <c:crossBetween val="${kind === 'bar' ? 'between' : 'midCat'}"/>
      </c:valAx>`;
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:date1904 val="0"/>
  <c:lang val="en-US"/>
  <c:roundedCorners val="0"/>
  <c:chart>
    ${buildRichTitleXml(cfg.title, 1300, true, '0F172A')}
    <c:autoTitleDeleted val="0"/>
    <c:plotArea>
      <c:layout/>
      ${plotChartXml}
      ${axesXml}
      <c:spPr>
        <a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>
        <a:ln w="9525"><a:solidFill><a:srgbClr val="CBD5E1"/></a:solidFill></a:ln>
      </c:spPr>
    </c:plotArea>
    <c:legend>
      <c:legendPos val="b"/>
      <c:overlay val="0"/>
    </c:legend>
    <c:plotVisOnly val="1"/>
    <c:dispBlanksAs val="gap"/>
  </c:chart>
  <c:spPr>
    <a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>
    <a:ln w="9525"><a:solidFill><a:srgbClr val="CBD5E1"/></a:solidFill></a:ln>
  </c:spPr>
</c:chartSpace>`;
}

function buildDrawingXml(anchor: NativeScatterChartConfig['anchor']): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <xdr:twoCellAnchor>
    <xdr:from>
      <xdr:col>${anchor.fromCol}</xdr:col>
      <xdr:colOff>0</xdr:colOff>
      <xdr:row>${anchor.fromRow}</xdr:row>
      <xdr:rowOff>0</xdr:rowOff>
    </xdr:from>
    <xdr:to>
      <xdr:col>${anchor.toCol}</xdr:col>
      <xdr:colOff>0</xdr:colOff>
      <xdr:row>${anchor.toRow}</xdr:row>
      <xdr:rowOff>0</xdr:rowOff>
    </xdr:to>
    <xdr:graphicFrame macro="">
      <xdr:nvGraphicFramePr>
        <xdr:cNvPr id="2" name="EconLab Native Chart"/>
        <xdr:cNvGraphicFramePr/>
      </xdr:nvGraphicFramePr>
      <xdr:xfrm>
        <a:off x="0" y="0"/>
        <a:ext cx="0" cy="0"/>
      </xdr:xfrm>
      <a:graphic>
        <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">
          <c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId1"/>
        </a:graphicData>
      </a:graphic>
    </xdr:graphicFrame>
    <xdr:clientData/>
  </xdr:twoCellAnchor>
</xdr:wsDr>`;
}

function buildDrawingRelsXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart1.xml"/>
</Relationships>`;
}

/**
 * Injects a strictly valid, live, editable OOXML Native Chart (Scatter / Line / Bar / Area)
 * into an ExcelJS-generated .xlsx buffer using JSZip.
 */
export async function injectNativeScatterChart(
  xlsxBuffer: ArrayBuffer | Uint8Array,
  config: NativeScatterChartConfig
): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(xlsxBuffer);

  zip.file('xl/charts/chart1.xml', buildChartXml(config));
  zip.file('xl/drawings/drawing1.xml', buildDrawingXml(config.anchor));
  zip.file('xl/drawings/_rels/drawing1.xml.rels', buildDrawingRelsXml());

  const sheetRelsPath = 'xl/worksheets/_rels/sheet1.xml.rels';
  let drawingRelId = 'rId1';
  const existingRelsFile = zip.file(sheetRelsPath);

  if (existingRelsFile) {
    const existingRelsXml = await existingRelsFile.async('string');
    const idMatches = [...existingRelsXml.matchAll(/Id="rId(\d+)"/g)];
    const maxId = idMatches.reduce((acc, m) => Math.max(acc, parseInt(m[1], 10)), 0);
    drawingRelId = `rId${maxId + 1}`;
    const relTag = `<Relationship Id="${drawingRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>`;
    const updatedRelsXml = existingRelsXml.replace('</Relationships>', `${relTag}</Relationships>`);
    zip.file(sheetRelsPath, updatedRelsXml);
  } else {
    const newRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="${drawingRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>
</Relationships>`;
    zip.file(sheetRelsPath, newRelsXml);
  }

  const sheetPath = 'xl/worksheets/sheet1.xml';
  const sheetFile = zip.file(sheetPath);
  if (!sheetFile) {
    throw new Error('sheet1.xml not found inside generated .xlsx archive');
  }
  let sheetXml = await sheetFile.async('string');

  if (!sheetXml.includes('xmlns:r=')) {
    sheetXml = sheetXml.replace(
      '<worksheet ',
      '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
    );
  }

  const drawingTag = `<drawing r:id="${drawingRelId}"/>`;
  if (sheetXml.includes('<legacyDrawing')) {
    sheetXml = sheetXml.replace('<legacyDrawing', `${drawingTag}<legacyDrawing`);
  } else if (sheetXml.includes('<tableParts')) {
    sheetXml = sheetXml.replace('<tableParts', `${drawingTag}<tableParts`);
  } else if (sheetXml.includes('<extLst')) {
    sheetXml = sheetXml.replace('<extLst', `${drawingTag}<extLst`);
  } else {
    sheetXml = sheetXml.replace('</worksheet>', `${drawingTag}</worksheet>`);
  }
  zip.file(sheetPath, sheetXml);

  const contentTypesPath = '[Content_Types].xml';
  const ctFile = zip.file(contentTypesPath);
  if (!ctFile) {
    throw new Error('[Content_Types].xml not found inside generated .xlsx archive');
  }
  let ctXml = await ctFile.async('string');

  const chartOverride =
    '<Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>';
  const drawingOverride =
    '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';

  if (!ctXml.includes('/xl/charts/chart1.xml')) {
    ctXml = ctXml.replace('</Types>', `${chartOverride}</Types>`);
  }
  if (!ctXml.includes('/xl/drawings/drawing1.xml')) {
    ctXml = ctXml.replace('</Types>', `${drawingOverride}</Types>`);
  }
  zip.file(contentTypesPath, ctXml);

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
