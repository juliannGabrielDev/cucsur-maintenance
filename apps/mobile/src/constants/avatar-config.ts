export const AVATAR_CATALOG = {
	slots: {
		head: [
			'001',
			'002',
			'003',
			'004',
			'005',
			'006',
			'007',
			'008',
			'009',
			'010',
			'011',
			'012',
			'013',
			'014',
			'015',
			'016',
			'017',
			'018',
			'019',
			'020',
			'021',
			'022',
			'023',
			'024',
		],
		body: ['001', '002', '003', '004', '005', '006', '007', '008'],
		glasses: ['000', '001', '002'],
		item: [
			'000',
			'001',
			'002',
			'003',
			'004',
			'005',
			'006',
			'007',
			'008',
			'009',
			'010',
			'011',
			'012',
			'014',
			'015',
			'016',
			'017',
			'018',
			'019',
			'020',
			'021',
			'022',
			'023',
			'024',
			'025',
			'026',
			'027',
			'028',
			'029',
			'030',
			'031',
			'032',
		],
		cat: [
			'000',
			'001',
			'002',
			'003',
			'004',
			'005',
			'006',
			'007',
			'008',
			'009',
			'010',
			'011',
		],
	},
	colors: {
		skin: [
			'#FFFFFF',
			'#FFD1A4',
			'#F4C9A8',
			'#D4A373',
			'#A8763E',
			'#5C3818',
			'#3F220F',
		],
		hair: [
			'#000000',
			'#2B1B17',
			'#4A3728',
			'#8B5A2B',
			'#D2B48C',
			'#FFD700',
			'#B22222',
			'#808080',
		],
		clothes: [
			'#3B82F6',
			'#E63946',
			'#10B981',
			'#F59E0B',
			'#6366F1',
			'#8B5CF6',
			'#EC4899',
			'#1F2937',
		],
		background: [
			'#EA580C', // orange
			'#0D9488', // teal
			'#16A34A', // green
			'#9333EA', // purple
			'#F6F5F4', // white
			'#3b82f6', // primary
			'#FF9F1C', // brutalist-orange
			'#FFDE59', // brutalist-yellow
			'#00E0C6', // brutalist-cyan
			'#FF6B9D', // brutalist-pink
			'#FF6B6B', // danger
		],
	},
};

export interface AvatarConfig {
	head: string;
	body: string;
	glasses: string;
	item: string;
	cat: string;
	skin: string;
	hair: string;
	clothes: string;
	background: string;
}

export const DEFAULT_AVATAR: AvatarConfig = {
	head: '005',
	body: '008',
	glasses: '000',
	item: '000',
	cat: '000',
	skin: '#FFFFFF',
	hair: '#000000',
	clothes: '#3B82F6',
	background: '#9333EA',
};

export const AVATAR_LABELS: Record<string, string> = {
	'body-001': 'Chaqueta corta',
	'body-002': 'Manga Corta',
	'body-003': 'Blusa holgada',
	'body-004': 'Polo',
	'body-005': 'Playera manga corta',
	'body-006': 'Chaqueta larga',
	'body-007': 'Gabardina',
	'body-008': 'Suéter',

	'glasses-000': 'Ninguno',
	'glasses-001': 'Lentes grandes',
	'glasses-002': 'Mini lentes',

	'cat-000': 'Sin Mascota',
	'cat-001': 'Gato 1',
	'cat-002': 'Gato 2',
	'cat-003': 'Gato 3',
	'cat-004': 'Gato 4',
	'cat-005': 'Gato 5',
	'cat-006': 'Gato 6',
	'cat-007': 'Gato 7',
	'cat-008': 'Gato 8',
	'cat-009': 'Gato 9',
	'cat-010': 'Gato 10',
	'cat-011': 'Gato 11',

	'item-000': 'Ninguno',
	'item-001': 'Gorro navideño',
	'item-002': 'Patito',
	'item-003': 'Helado',
	'item-004': 'Flor',
	'item-005': 'Corona',
	'item-006': 'Aureola',
	'item-007': 'Orejas de conejo',
	'item-008': 'Antenitas',
	'item-009': 'Tenazas',
	'item-010': 'Sushi de salmón',
	'item-011': 'Hojitas',
	'item-012': 'Cerveza',
	'item-014': 'Cámara',
	'item-015': 'Sushi de camarón',
	'item-016': 'Campanilla de viento',
	'item-017': 'Ranita',
	'item-018': 'Botella',
	'item-019': 'Bola de takoyaki',
	'item-020': 'Chocobanana',
	'item-021': 'Yo-yo de agua',
	'item-022': 'Pelota',
	'item-023': 'Girasol',
	'item-024': 'Berenjena',
	'item-025': 'Tiburón',
	'item-026': 'Máscara Kitsune',
	'item-027': 'Banana',
	'item-028': 'Sandía',
	'item-029': 'Piña',
	'item-030': 'Manzana acaramelada japonesa',
	'item-031': 'Gafas de sol',
	'item-032': 'Máscara de buceo',
};
