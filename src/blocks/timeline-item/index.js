import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';
import metadata from './block.json';
import Edit from './edit';
import { BLOCK_ICONS } from '../../shared/icons';

registerBlockType( metadata.name, {
	icon: BLOCK_ICONS.timelineItem,
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );