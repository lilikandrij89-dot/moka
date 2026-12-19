import ModalShell from './ModalShell';
import { CONTACTS } from '../data';

export default function PrivacyModal({ isOpen, onClose }) {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Політика обробки персональних даних"
      maxWidthClass="max-w-xl"
    >
      <div className="p-6 sm:p-8 max-h-[82vh] overflow-y-auto overscroll-contain custom-scroll space-y-4 text-sm text-[#232521]/85 leading-relaxed">
        <h3 className="font-display text-xl font-semibold text-[#232521] pr-10">
          Політика обробки даних
        </h3>
        <p>
          Комплекс <strong>MOKA</strong> ({CONTACTS.addressLine1}, {CONTACTS.addressLine2}) збирає лише ті дані, які ви добровільно вводите під час бронювання столика або квитків у кінотеатр: ім’я, контактний номер телефону та деталі вашого бронювання.
        </p>
        <div className="space-y-2">
          <p className="font-semibold text-[#232521]">Для чого використовуються дані:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Підтвердження бронювання столика чи місць у залі MOKA Cinema.</li>
            <li>Оперативний зв’язок із вами у разі змін у розкладі сеансів або уточнення деталей візиту.</li>
            <li>Внутрішній облік відвідувань без передачі третім особам.</li>
          </ul>
        </div>
        <p>
          Ви можете у будь-який момент змінити, скасувати бронювання або попросити видалити ваші контактні дані за телефоном{' '}
          <a href={CONTACTS.restaurantPhoneHref} className="text-[#A34A28] font-semibold underline">
            {CONTACTS.restaurantPhoneDisplay}
          </a>
          .
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-[#232521] text-[#F6F2EB] text-sm font-semibold hover:bg-[#A34A28] transition-colors cursor-pointer"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
