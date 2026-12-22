import { BlurTargetView } from 'expo-blur';
import React, {
	type ComponentRef,
	createContext,
	useContext,
	useRef,
} from 'react';
import { View } from 'react-native';

type BlurTargetRef = ComponentRef<typeof View>;

const BlurTargetContext =
	createContext<React.RefObject<BlurTargetRef | null> | null>(null);

export function BlurTargetProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const ref = useRef<BlurTargetRef>(null);
	return (
		<BlurTargetContext.Provider value={ref}>
			<BlurTargetView ref={ref} style={{ flex: 1 }}>
				{children}
			</BlurTargetView>
		</BlurTargetContext.Provider>
	);
}

export function useBlurTarget() {
	const context = useContext(BlurTargetContext);
	return context || { current: null };
}
