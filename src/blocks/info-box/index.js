import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';
import metadata from './block.json';
import Edit from './edit';
import { BLOCK_ICONS } from '../../shared/icons';
import './style.scss';
import './editor.scss';

registerBlockType( metadata.name, {
	icon: BLOCK_ICONS.infoBox,
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );