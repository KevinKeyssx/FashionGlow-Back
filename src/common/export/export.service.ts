import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';

const pdfMake = require( 'pdfmake' );

pdfMake.setFonts({
	Roboto	: {
		normal		: 'Helvetica',
		bold		: 'Helvetica-Bold',
		italics		: 'Helvetica-Oblique',
		bolditalics	: 'Helvetica-BoldOblique',
	},
});

export interface ExcelColumnDefinition {
	header	: string;
	key		: string;
	width	: number;
}

export interface ExcelExportPayload<T = Record<string, any>> {
	sheetName	: string;
	columns		: ExcelColumnDefinition[];
	data		: T[];
}

export interface PdfStatItem {
	label	: string;
	value	: string | number;
}

export interface PdfExportPayload {
	title			: string;
	subtitle?		: string;
	stats?			: PdfStatItem[];
	headers			: string[];
	widths			: ( string | number )[];
	rows			: any[][];
	pageOrientation?	: 'landscape' | 'portrait';
	pageSize?		: string;
}

@Injectable()
export class ExportService {
	async generateExcel<T = Record<string, any>>( payload: ExcelExportPayload<T> ): Promise<Buffer> {
		const workbook = new ExcelJS.Workbook();
		workbook.creator = 'Fashion Glow Admin';
		workbook.created = new Date();

		const worksheet = workbook.addWorksheet( payload.sheetName, {
			views	: [ { showGridLines: true } ],
		});

		worksheet.columns = payload.columns;

		const headerRow = worksheet.getRow( 1 );
		headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
		headerRow.fill = {
			type	: 'pattern',
			pattern	: 'solid',
			fgColor	: { argb: 'FFE11D48' },
		};
		headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
		headerRow.height = 26;

		for ( const item of payload.data ) {
			const row = worksheet.addRow( item );
			row.alignment = { vertical: 'middle' };
			row.height = 20;
		}

		const buffer = await workbook.xlsx.writeBuffer();
		return Buffer.from( buffer );
	}

	async generatePdf( payload: PdfExportPayload ): Promise<Buffer> {
		const content: any[] = [];

		if ( payload.stats && payload.stats.length > 0 ) {
			content.push(
				{
					columns	: [
						[
							{ text: 'FASHION GLOW', fontSize: 18, bold: true, color: '#E11D48' },
							{ text: 'Panel de Control Administrativo', fontSize: 9, color: '#64748B' },
						],
						[
							{ text: payload.title.toUpperCase(), fontSize: 14, bold: true, alignment: 'right' },
							{
								text		: payload.subtitle || `Generado: ${ new Date().toLocaleString( 'es-CL' ) }`,
								fontSize	: 8,
								color		: '#94A3B8',
								alignment	: 'right',
							},
						],
					],
				},
				{
					canvas	: [
						{
							type		: 'line',
							x1			: 0,
							y1			: 10,
							x2			: 782,
							y2			: 10,
							lineWidth	: 1.5,
							lineColor	: '#F43F5E',
						},
					],
					margin	: [ 0, 5, 0, 15 ],
				},
				{
					columns	: [
						{
							text		: payload.stats.map( ( s, idx ) => ([
								{ text: `${ s.label }: `, bold: true },
								`${ s.value }${ idx < payload.stats!.length - 1 ? ' | ' : '' }`,
							]) ).flat(),
							fontSize	: 9,
							color		: '#334155',
						},
					],
					margin	: [ 0, 0, 0, 12 ],
				},
			);
		} else {
			content.push(
				{
					text	: payload.title,
					style	: 'header',
				},
				{
					text	: payload.subtitle || `Reporte generado: ${ new Date().toLocaleString( 'es-CL' ) } | Total: ${ payload.rows.length } registros`,
					style	: 'subheader',
				},
			);
		}

		const headerRow = payload.headers.map( ( h ) => ({
			text	: h,
			style	: 'tableHeader',
		}) );

		content.push({
			table	: {
				headerRows	: 1,
				widths		: payload.widths,
				body		: [
					headerRow,
					...payload.rows,
				],
			},
			layout	: {
				fillColor	: ( rowIndex: number ): string | null => {
					if ( rowIndex === 0 ) return '#E11D48';
					return rowIndex % 2 === 0 ? '#F9FAFB' : null;
				},
				hLineWidth		: (): number => 0.5,
				vLineWidth		: (): number => 0.5,
				hLineColor		: (): string => '#E5E7EB',
				vLineColor		: (): string => '#E5E7EB',
				paddingTop		: (): number => 6,
				paddingBottom	: (): number => 6,
			},
		});

		const docDefinition: any = {
			pageOrientation	: payload.pageOrientation || 'landscape',
			pageSize		: payload.pageSize || 'A4',
			pageMargins		: [ 24, 24, 24, 24 ],
			content,
			styles			: {
				header		: {
					fontSize	: 15,
					bold		: true,
					color		: '#E11D48',
					margin		: [ 0, 0, 0, 4 ],
				},
				subheader	: {
					fontSize	: 9,
					color		: '#6B7280',
					margin		: [ 0, 0, 0, 10 ],
				},
				tableHeader	: {
					fontSize	: 8,
					bold		: true,
					color		: '#FFFFFF',
					alignment	: 'center',
				},
			},
			defaultStyle	: {
				fontSize	: 8,
				color		: '#1E293B',
			},
		};

		return new Promise<Buffer>( ( resolve, reject ) => {
			try {
				const pdfDoc = pdfMake.createPdf( docDefinition );
				pdfDoc.getBuffer( ( buffer: Buffer ) => {
					resolve( buffer );
				});
			} catch ( err ) {
				reject( err );
			}
		});
	}
}
